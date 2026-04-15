import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getStripe } from "@/lib/stripe";
import { publicEnv, requireEnv } from "@/lib/env";
import { getOrCreateDbUser } from "@/lib/users";
import { rateLimit, clientIp } from "@/lib/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const rl = rateLimit(`portal:${clientIp(req)}`, { limit: 10, windowMs: 60_000 });
  if (!rl.ok) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  requireEnv("STRIPE_SECRET_KEY");

  const dbUser = await getOrCreateDbUser();
  if (!dbUser?.stripe_customer_id) {
    return NextResponse.json({ error: "No Stripe customer on file" }, { status: 400 });
  }

  const base = publicEnv.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const session = await getStripe().billingPortal.sessions.create({
    customer: dbUser.stripe_customer_id,
    return_url: `${base}/settings`,
  });

  return NextResponse.json({ url: session.url });
}
