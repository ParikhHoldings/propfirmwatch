-- 0001_constraints.sql
-- Adds production-grade constraints, missing indexes, and an updated_at trigger.

-- Restrict subscription tier to known values.
ALTER TABLE users
  DROP CONSTRAINT IF EXISTS users_subscription_tier_chk,
  ADD  CONSTRAINT users_subscription_tier_chk
    CHECK (subscription_tier IN ('trial', 'trader', 'pro'));

-- Restrict subscription status to known values.
ALTER TABLE subscriptions
  DROP CONSTRAINT IF EXISTS subscriptions_status_chk,
  ADD  CONSTRAINT subscriptions_status_chk
    CHECK (status IN ('trialing', 'active', 'past_due', 'canceled', 'incomplete', 'unpaid'));

-- Restrict alert status / severity values.
ALTER TABLE user_alerts
  DROP CONSTRAINT IF EXISTS user_alerts_status_chk,
  ADD  CONSTRAINT user_alerts_status_chk
    CHECK (status IN ('unread', 'read', 'dismissed'));

ALTER TABLE rule_changes
  DROP CONSTRAINT IF EXISTS rule_changes_severity_chk,
  ADD  CONSTRAINT rule_changes_severity_chk
    CHECK (severity IN ('critical', 'high', 'medium', 'low'));

-- Health score must stay in 0..100.
ALTER TABLE prop_firms
  DROP CONSTRAINT IF EXISTS prop_firms_health_score_chk,
  ADD  CONSTRAINT prop_firms_health_score_chk
    CHECK (health_score BETWEEN 0 AND 100);

-- Ensure trial_ends_at can be set on newly created users without surprises.
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_subscriptions_stripe_id ON subscriptions(stripe_subscription_id);
CREATE INDEX IF NOT EXISTS idx_user_alerts_user_status ON user_alerts(user_id, status);
CREATE INDEX IF NOT EXISTS idx_prop_firms_active_health ON prop_firms(active, health_score DESC);

-- Auto-update prop_firms.updated_at whenever the row changes.
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS prop_firms_set_updated_at ON prop_firms;
CREATE TRIGGER prop_firms_set_updated_at
BEFORE UPDATE ON prop_firms
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
