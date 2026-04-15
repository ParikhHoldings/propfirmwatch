/**
 * Lightweight in-memory rate limiter. Good enough for single-instance
 * deployments (Vercel routes stay warm briefly). For multi-region or
 * horizontally scaled deployments, swap this out for Upstash/Redis.
 */

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

function sweep(now: number) {
  if (buckets.size < 1000) return;
  for (const [key, b] of buckets) {
    if (b.resetAt <= now) buckets.delete(key);
  }
}

export type RateLimitResult = {
  ok: boolean;
  remaining: number;
  resetAt: number;
  retryAfterMs: number;
};

export function rateLimit(
  key: string,
  options: { limit: number; windowMs: number },
): RateLimitResult {
  const now = Date.now();
  sweep(now);
  let b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    b = { count: 0, resetAt: now + options.windowMs };
    buckets.set(key, b);
  }
  b.count++;
  const remaining = Math.max(0, options.limit - b.count);
  const ok = b.count <= options.limit;
  return {
    ok,
    remaining,
    resetAt: b.resetAt,
    retryAfterMs: ok ? 0 : b.resetAt - now,
  };
}

export function clientIp(req: Request): string {
  // Prefer standard proxy headers (Vercel, Cloudflare, etc.)
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]!.trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}
