import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { z } from "zod";
import { getOrCreateDbUser } from "@/lib/users";
import {
  addToWatchlist,
  getWatchlist,
  removeFromWatchlist,
  WatchlistLimitError,
} from "@/lib/watchlist";
import { rateLimit, clientIp } from "@/lib/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  firmId: z.string().uuid(),
});

async function authedUser() {
  const { userId } = await auth();
  if (!userId) return null;
  return getOrCreateDbUser();
}

export async function GET() {
  const user = await authedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const items = await getWatchlist(user.id);
  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const rl = rateLimit(`watchlist-write:${clientIp(req)}`, { limit: 30, windowMs: 60_000 });
  if (!rl.ok) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

  const user = await authedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body", issues: parsed.error.issues }, { status: 400 });
  }

  try {
    await addToWatchlist({
      userId: user.id,
      firmId: parsed.data.firmId,
      tier: user.subscription_tier,
    });
  } catch (err) {
    if (err instanceof WatchlistLimitError) {
      return NextResponse.json({ error: err.message, max: err.max }, { status: 402 });
    }
    throw err;
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const user = await authedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const firmId = url.searchParams.get("firmId");
  if (!firmId) return NextResponse.json({ error: "firmId required" }, { status: 400 });
  await removeFromWatchlist(user.id, firmId);
  return NextResponse.json({ ok: true });
}
