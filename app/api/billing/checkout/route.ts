import { NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { z } from "zod";
import { getStripe, tierToPriceId } from "@/lib/stripe";
import { publicEnv, requireEnv } from "@/lib/env";
import { getOrCreateDbUser } from "@/lib/users";
import { rateLimit, clientIp } from "@/lib/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  tier: z.enum(["trader", "pro"]),
});

export async function POST(req: Request) {
  const rl = rateLimit(`checkout:${clientIp(req)}`, { limit: 10, windowMs: 60_000 });
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429, headers: { "Retry-After": String(Math.ceil(rl.retryAfterMs / 1000)) } },
    );
  }

  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const json = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body", issues: parsed.error.issues }, { status: 400 });
  }

  const priceId = tierToPriceId(parsed.data.tier);
  if (!priceId) {
    return NextResponse.json({ error: "Pricing not configured for this tier" }, { status: 503 });
  }

  // Ensure env is set before starting a Stripe flow.
  requireEnv("STRIPE_SECRET_KEY");

  const dbUser = await getOrCreateDbUser();
  const clerk = await currentUser();
  const email =
    clerk?.emailAddresses?.find((e) => e.id === clerk.primaryEmailAddressId)?.emailAddress;

  const stripe = getStripe();
  const base = publicEnv.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: priceId, quantity: 1 }],
    client_reference_id: userId,
    customer: dbUser?.stripe_customer_id ?? undefined,
    customer_email: dbUser?.stripe_customer_id ? undefined : email,
    success_url: `${base}/settings?checkout=success`,
    cancel_url: `${base}/settings?checkout=cancel`,
    allow_promotion_codes: true,
    subscription_data: {
      trial_period_days: 14,
      metadata: { clerk_id: userId },
    },
  });

  return NextResponse.json({ url: session.url });
}
