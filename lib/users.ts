import { auth, currentUser } from "@clerk/nextjs/server";
import { query, queryOne } from "./db";
import { features } from "./env";
import type { SubscriptionTier, UserRow } from "./types";

/**
 * Returns the authenticated user's DB row, creating it on first visit if the
 * Clerk webhook has not yet synced the account. Returns null if the user is
 * not signed in or the database is not configured.
 */
export async function getOrCreateDbUser(): Promise<UserRow | null> {
  const { userId } = await auth();
  if (!userId || !features.database) return null;

  const existing = await queryOne<UserRow>(
    `SELECT * FROM users WHERE clerk_id = $1`,
    [userId],
  );
  if (existing) return existing;

  // Fall back to creating the user on-demand if the webhook hasn't fired yet.
  const clerkUser = await currentUser();
  const email =
    clerkUser?.emailAddresses?.find((e) => e.id === clerkUser.primaryEmailAddressId)
      ?.emailAddress ?? clerkUser?.emailAddresses?.[0]?.emailAddress;

  if (!email) return null;

  const created = await queryOne<UserRow>(
    `INSERT INTO users (clerk_id, email)
     VALUES ($1, $2)
     ON CONFLICT (clerk_id) DO UPDATE SET email = EXCLUDED.email
     RETURNING *`,
    [userId, email],
  );
  return created;
}

export async function upsertUserFromClerk(params: {
  clerkId: string;
  email: string;
}): Promise<UserRow | null> {
  if (!features.database) return null;
  return queryOne<UserRow>(
    `INSERT INTO users (clerk_id, email)
     VALUES ($1, $2)
     ON CONFLICT (clerk_id) DO UPDATE SET email = EXCLUDED.email
     RETURNING *`,
    [params.clerkId, params.email],
  );
}

export async function deleteUserByClerkId(clerkId: string): Promise<void> {
  if (!features.database) return;
  await query(`DELETE FROM users WHERE clerk_id = $1`, [clerkId]);
}

export async function updateSubscription(params: {
  userId: string;
  tier: SubscriptionTier;
  stripeCustomerId?: string | null;
  stripeSubscriptionId?: string | null;
  status?: string;
  periodEnd?: Date | null;
}): Promise<void> {
  if (!features.database) return;
  await query(
    `UPDATE users
     SET subscription_tier = $2,
         stripe_customer_id = COALESCE($3, stripe_customer_id)
     WHERE id = $1`,
    [params.userId, params.tier, params.stripeCustomerId ?? null],
  );
  if (params.stripeSubscriptionId) {
    await query(
      `INSERT INTO subscriptions (user_id, stripe_subscription_id, tier, status, current_period_end)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (user_id) DO UPDATE SET
         stripe_subscription_id = EXCLUDED.stripe_subscription_id,
         tier = EXCLUDED.tier,
         status = EXCLUDED.status,
         current_period_end = EXCLUDED.current_period_end`,
      [
        params.userId,
        params.stripeSubscriptionId,
        params.tier,
        params.status ?? "active",
        params.periodEnd ?? null,
      ],
    );
  }
}
