import { NextResponse } from "next/server";
import { z } from "zod";
import { listFirms } from "@/lib/firms";
import { rateLimit, clientIp } from "@/lib/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const querySchema = z.object({
  q: z.string().max(80).optional(),
  minHealth: z.coerce.number().min(0).max(100).optional(),
  sort: z.enum(["health_desc", "health_asc", "name_asc", "recent_change"]).optional(),
  limit: z.coerce.number().min(1).max(100).optional(),
  offset: z.coerce.number().min(0).optional(),
});

export async function GET(req: Request) {
  const rl = rateLimit(`firms-list:${clientIp(req)}`, { limit: 60, windowMs: 60_000 });
  if (!rl.ok) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

  const url = new URL(req.url);
  const parsed = querySchema.safeParse(Object.fromEntries(url.searchParams));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid query", issues: parsed.error.issues }, { status: 400 });
  }
  const { q, minHealth, sort, limit, offset } = parsed.data;
  const result = await listFirms({ search: q, minHealth, sort, limit, offset });
  return NextResponse.json(result);
}
