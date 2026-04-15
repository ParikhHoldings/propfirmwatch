import { query, queryOne } from "./db";
import { features } from "./env";
import type { PropFirmRow, RuleChangeRow } from "./types";

export type FirmListFilters = {
  search?: string;
  minHealth?: number;
  sort?: "health_desc" | "health_asc" | "name_asc" | "recent_change";
  limit?: number;
  offset?: number;
};

export async function listFirms(
  filters: FirmListFilters = {},
): Promise<{ rows: PropFirmRow[]; total: number }> {
  if (!features.database) return { rows: [], total: 0 };

  const { search, minHealth, sort = "health_desc", limit = 50, offset = 0 } = filters;
  const where: string[] = ["active = TRUE"];
  const params: unknown[] = [];

  if (search) {
    params.push(`%${search.toLowerCase()}%`);
    where.push(`LOWER(name) LIKE $${params.length}`);
  }
  if (typeof minHealth === "number") {
    params.push(minHealth);
    where.push(`health_score >= $${params.length}`);
  }

  const orderBy =
    sort === "health_asc"
      ? "health_score ASC, name ASC"
      : sort === "name_asc"
        ? "name ASC"
        : sort === "recent_change"
          ? "updated_at DESC"
          : "health_score DESC, name ASC";

  params.push(limit, offset);
  const sql = `SELECT * FROM prop_firms WHERE ${where.join(" AND ")}
               ORDER BY ${orderBy}
               LIMIT $${params.length - 1} OFFSET $${params.length}`;
  const res = await query<PropFirmRow>(sql, params);
  const countRes = await query<{ count: string }>(
    `SELECT COUNT(*)::int AS count FROM prop_firms WHERE ${where.join(" AND ")}`,
    params.slice(0, -2),
  );
  return { rows: res.rows, total: Number(countRes.rows[0]?.count ?? 0) };
}

export async function getFirmBySlug(slug: string): Promise<PropFirmRow | null> {
  if (!features.database) return null;
  return queryOne<PropFirmRow>(`SELECT * FROM prop_firms WHERE slug = $1 AND active = TRUE`, [
    slug,
  ]);
}

export async function getFirmsByIds(ids: string[]): Promise<PropFirmRow[]> {
  if (!features.database || ids.length === 0) return [];
  const res = await query<PropFirmRow>(
    `SELECT * FROM prop_firms WHERE id = ANY($1::uuid[]) AND active = TRUE`,
    [ids],
  );
  return res.rows;
}

export async function getRecentRuleChanges(
  firmId: string,
  limit = 10,
): Promise<RuleChangeRow[]> {
  if (!features.database) return [];
  const res = await query<RuleChangeRow>(
    `SELECT * FROM rule_changes WHERE firm_id = $1 ORDER BY detected_at DESC LIMIT $2`,
    [firmId, limit],
  );
  return res.rows;
}
