import { query, queryOne } from "./db";
import { features } from "./env";
import { TIER_LIMITS, type PropFirmRow, type SubscriptionTier } from "./types";

export async function getWatchlist(userId: string): Promise<PropFirmRow[]> {
  if (!features.database) return [];
  const res = await query<PropFirmRow>(
    `SELECT f.*
     FROM watchlist w
     JOIN prop_firms f ON f.id = w.firm_id
     WHERE w.user_id = $1
     ORDER BY w.added_at DESC`,
    [userId],
  );
  return res.rows;
}

export async function getWatchlistCount(userId: string): Promise<number> {
  if (!features.database) return 0;
  const row = await queryOne<{ count: string }>(
    `SELECT COUNT(*)::int AS count FROM watchlist WHERE user_id = $1`,
    [userId],
  );
  return Number(row?.count ?? 0);
}

export class WatchlistLimitError extends Error {
  constructor(public readonly max: number) {
    super(`Watchlist limit reached (${max} firms).`);
  }
}

export async function addToWatchlist(params: {
  userId: string;
  firmId: string;
  tier: SubscriptionTier;
}): Promise<void> {
  if (!features.database) return;
  const limits = TIER_LIMITS[params.tier];
  const current = await getWatchlistCount(params.userId);
  if (current >= limits.maxFirms) {
    const existing = await queryOne(
      `SELECT 1 FROM watchlist WHERE user_id = $1 AND firm_id = $2`,
      [params.userId, params.firmId],
    );
    if (!existing) throw new WatchlistLimitError(limits.maxFirms);
  }
  await query(
    `INSERT INTO watchlist (user_id, firm_id)
     VALUES ($1, $2)
     ON CONFLICT (user_id, firm_id) DO NOTHING`,
    [params.userId, params.firmId],
  );
}

export async function removeFromWatchlist(userId: string, firmId: string): Promise<void> {
  if (!features.database) return;
  await query(`DELETE FROM watchlist WHERE user_id = $1 AND firm_id = $2`, [userId, firmId]);
}

export async function isWatching(userId: string, firmId: string): Promise<boolean> {
  if (!features.database) return false;
  const row = await queryOne(
    `SELECT 1 FROM watchlist WHERE user_id = $1 AND firm_id = $2`,
    [userId, firmId],
  );
  return Boolean(row);
}
