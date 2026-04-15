import { query, queryOne } from "./db";
import { features } from "./env";
import type { AlertStatus, Severity } from "./types";

export type AlertRow = {
  id: string;
  user_id: string;
  rule_change_id: string;
  status: AlertStatus;
  notified_at: Date;
  read_at: Date | null;
  // Joined:
  firm_id: string;
  firm_name: string;
  firm_slug: string;
  change_type: string;
  severity: Severity;
  field_changed: string | null;
  old_value: string | null;
  new_value: string | null;
  ai_summary: string | null;
  detected_at: Date;
};

export async function listUserAlerts(params: {
  userId: string;
  status?: AlertStatus;
  severity?: Severity;
  limit?: number;
}): Promise<AlertRow[]> {
  if (!features.database) return [];
  const where: string[] = ["a.user_id = $1"];
  const vals: unknown[] = [params.userId];
  if (params.status) {
    vals.push(params.status);
    where.push(`a.status = $${vals.length}`);
  }
  if (params.severity) {
    vals.push(params.severity);
    where.push(`rc.severity = $${vals.length}`);
  }
  vals.push(params.limit ?? 50);
  const res = await query<AlertRow>(
    `SELECT a.id, a.user_id, a.rule_change_id, a.status, a.notified_at, a.read_at,
            rc.firm_id, rc.change_type, rc.severity, rc.field_changed,
            rc.old_value, rc.new_value, rc.ai_summary, rc.detected_at,
            f.name AS firm_name, f.slug AS firm_slug
     FROM user_alerts a
     JOIN rule_changes rc ON rc.id = a.rule_change_id
     JOIN prop_firms f ON f.id = rc.firm_id
     WHERE ${where.join(" AND ")}
     ORDER BY a.notified_at DESC
     LIMIT $${vals.length}`,
    vals,
  );
  return res.rows;
}

export async function countUnreadAlerts(userId: string): Promise<number> {
  if (!features.database) return 0;
  const row = await queryOne<{ count: string }>(
    `SELECT COUNT(*)::int AS count FROM user_alerts WHERE user_id = $1 AND status = 'unread'`,
    [userId],
  );
  return Number(row?.count ?? 0);
}

export async function markAlertRead(userId: string, alertId: string): Promise<void> {
  if (!features.database) return;
  await query(
    `UPDATE user_alerts
     SET status = 'read', read_at = NOW()
     WHERE id = $1 AND user_id = $2`,
    [alertId, userId],
  );
}

export async function markAllAlertsRead(userId: string): Promise<void> {
  if (!features.database) return;
  await query(
    `UPDATE user_alerts
     SET status = 'read', read_at = NOW()
     WHERE user_id = $1 AND status = 'unread'`,
    [userId],
  );
}

export async function countRecentRuleChanges(days = 7): Promise<number> {
  if (!features.database) return 0;
  const row = await queryOne<{ count: string }>(
    `SELECT COUNT(*)::int AS count FROM rule_changes WHERE detected_at >= NOW() - INTERVAL '${days} days'`,
  );
  return Number(row?.count ?? 0);
}
