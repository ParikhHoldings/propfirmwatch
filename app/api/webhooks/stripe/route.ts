import { headers } from "next/headers";
import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe, priceIdToTier } from "@/lib/stripe";
import { query, queryOne } from "@/lib/db";
import { features, requireEnv } from "@/lib/env";
import type { UserRow } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function userFromCustomer(customerId: string | null): Promise<UserRow | null> {
  if (!customerId || !features.database) return null;
  return queryOne<UserRow>(`SELECT * FROM users WHERE stripe_customer_id = $1`, [customerId]);
}

async function persistSubscription(
  user: UserRow,
  sub: Stripe.Subscription,
): Promise<void> {
  const price = sub.items?.data?.[0]?.price?.id ?? null;
  const tier = priceIdToTier(price) ?? "trader";
  const status = sub.status;
  const periodEnd = (() => {
    const raw = (sub as unknown as { current_period_end?: number }).current_period_end;
    return typeof raw === "number" ? new Date(raw * 1000) : null;
  })();

  await query(
    `UPDATE users SET subscription_tier = $2 WHERE id = $1`,
    [user.id, status === "active" || status === "trialing" ? tier : "trial"],
  );

  await query(
    `INSERT INTO subscriptions (user_id, stripe_subscription_id, tier, status, current_period_end)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (user_id) DO UPDATE SET
       stripe_subscription_id = EXCLUDED.stripe_subscription_id,
       tier = EXCLUDED.tier,
       status = EXCLUDED.status,
       current_period_end = EXCLUDED.current_period_end`,
    [user.id, sub.id, tier, status, periodEnd],
  );
}

export async function POST(req: Request) {
  const { STRIPE_WEBHOOK_SECRET } = requireEnv("STRIPE_WEBHOOK_SECRET");

  const sig = (await headers()).get("stripe-signature");
  if (!sig) return NextResponse.json({ error: "Missing signature" }, { status: 400 });

  const body = await req.text();
  const stripe = getStripe();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "bad signature";
    return NextResponse.json({ error: `Webhook error: ${msg}` }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const clerkId = session.client_reference_id;
        const customerId =
          typeof session.customer === "string" ? session.customer : session.customer?.id ?? null;
        if (clerkId && customerId && features.database) {
          await query(
            `UPDATE users SET stripe_customer_id = $2 WHERE clerk_id = $1 AND (stripe_customer_id IS NULL OR stripe_customer_id <> $2)`,
            [clerkId, customerId],
          );
        }
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const sub = event.data.object as Stripe.Subscription;
        const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
        const user = await userFromCustomer(customerId);
        if (user) await persistSubscription(user, sub);
        break;
      }
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
        const user = await userFromCustomer(customerId);
        if (user && features.database) {
          await query(`UPDATE users SET subscription_tier = 'trial' WHERE id = $1`, [user.id]);
          await query(
            `UPDATE subscriptions SET status = 'canceled' WHERE user_id = $1`,
            [user.id],
          );
        }
        break;
      }
      default:
        // Ignore events we don't handle.
        break;
    }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error("[stripe-webhook] handler failed:", event.type, err);
    return NextResponse.json({ error: "Handler failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
