export type SubscriptionTier = "trial" | "trader" | "pro";
export type SubscriptionStatus =
  | "trialing"
  | "active"
  | "past_due"
  | "canceled"
  | "incomplete"
  | "unpaid";

export type Severity = "critical" | "high" | "medium" | "low";
export type AlertStatus = "unread" | "read" | "dismissed";

export type ChallengeType = {
  name: string;
  fee: number;
  target: number;
  max_daily_dd: number;
  max_dd: number;
};

export type PropFirmRow = {
  id: string;
  name: string;
  slug: string;
  website: string | null;
  rules_page_url: string | null;
  challenge_types: ChallengeType[] | null;
  payout_split_min: number | null;
  payout_split_max: number | null;
  payout_min_threshold: number | null;
  payout_frequency: string | null;
  news_trading_allowed: boolean | null;
  weekend_holding_allowed: boolean | null;
  ea_allowed: boolean | null;
  hft_allowed: boolean | null;
  health_score: number;
  trustpilot_rating: string | null;
  trustpilot_count: number | null;
  active: boolean;
  last_scraped_at: Date | null;
  created_at: Date;
  updated_at: Date;
};

export type UserRow = {
  id: string;
  clerk_id: string;
  email: string;
  subscription_tier: SubscriptionTier;
  trial_ends_at: Date | null;
  stripe_customer_id: string | null;
  created_at: Date;
};

export type RuleChangeRow = {
  id: string;
  firm_id: string;
  from_snapshot_id: string | null;
  to_snapshot_id: string | null;
  change_type: string;
  severity: Severity;
  field_changed: string | null;
  old_value: string | null;
  new_value: string | null;
  ai_summary: string | null;
  detected_at: Date;
};

export type WatchlistLimits = {
  maxFirms: number;
  realtimeAlerts: boolean;
  comparison: boolean;
  history: boolean;
};

export const TIER_LIMITS: Record<SubscriptionTier, WatchlistLimits> = {
  trial: { maxFirms: 5, realtimeAlerts: false, comparison: true, history: false },
  trader: { maxFirms: 5, realtimeAlerts: false, comparison: false, history: false },
  pro: { maxFirms: 999, realtimeAlerts: true, comparison: true, history: true },
};
