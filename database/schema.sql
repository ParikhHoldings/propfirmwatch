-- PropFirmWatch — Database Schema
-- PostgreSQL (Railway) — 2026-04-03

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  clerk_id VARCHAR(255) UNIQUE NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  subscription_tier VARCHAR(20) DEFAULT 'trial',
  trial_ends_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '14 days'),
  stripe_customer_id VARCHAR(255),
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_users_clerk_id ON users(clerk_id);

-- Prop firms database
CREATE TABLE prop_firms (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(100) UNIQUE NOT NULL,
  website VARCHAR(500),
  rules_page_url VARCHAR(500),
  -- Current account types/challenges
  challenge_types JSONB, -- [{name: "Standard", fee: 199, target: 8, max_daily_dd: 5, max_dd: 10}]
  -- Payout info
  payout_split_min INTEGER, -- e.g. 70 (%)
  payout_split_max INTEGER,
  payout_min_threshold INTEGER, -- minimum payout amount in USD
  payout_frequency VARCHAR(50), -- 'bi-weekly', 'monthly', 'on-demand'
  -- Trading rules
  news_trading_allowed BOOLEAN,
  weekend_holding_allowed BOOLEAN,
  ea_allowed BOOLEAN,
  hft_allowed BOOLEAN,
  -- Health
  health_score INTEGER DEFAULT 50, -- 0-100
  trustpilot_rating DECIMAL(3,1),
  trustpilot_count INTEGER,
  -- Status
  active BOOLEAN DEFAULT TRUE,
  last_scraped_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_prop_firms_slug ON prop_firms(slug);
CREATE INDEX idx_prop_firms_health ON prop_firms(health_score);

-- Snapshots of firm rules (for diffing)
CREATE TABLE firm_snapshots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  firm_id UUID REFERENCES prop_firms(id) ON DELETE CASCADE,
  snapshot_hash VARCHAR(64) NOT NULL,
  rules_content TEXT, -- full scraped rules page text
  structured_rules JSONB, -- extracted key rules
  scraped_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_firm_snapshots_firm ON firm_snapshots(firm_id);
CREATE INDEX idx_firm_snapshots_scraped ON firm_snapshots(scraped_at);

-- Detected changes
CREATE TABLE rule_changes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  firm_id UUID REFERENCES prop_firms(id) ON DELETE CASCADE,
  from_snapshot_id UUID REFERENCES firm_snapshots(id),
  to_snapshot_id UUID REFERENCES firm_snapshots(id),
  change_type VARCHAR(50) NOT NULL, -- 'drawdown_change','news_ban','payout_change','fee_change','new_rule','removed_rule'
  severity VARCHAR(20) DEFAULT 'medium', -- 'critical','high','medium','low'
  field_changed VARCHAR(100),
  old_value TEXT,
  new_value TEXT,
  ai_summary TEXT,
  detected_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_rule_changes_firm ON rule_changes(firm_id);
CREATE INDEX idx_rule_changes_severity ON rule_changes(severity);
CREATE INDEX idx_rule_changes_detected ON rule_changes(detected_at);

-- Health score history
CREATE TABLE health_scores (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  firm_id UUID REFERENCES prop_firms(id) ON DELETE CASCADE,
  score INTEGER NOT NULL,
  trustpilot_rating DECIMAL(3,1),
  trustpilot_count INTEGER,
  reddit_sentiment DECIMAL(5,2),
  payout_complaint_count INTEGER,
  score_date DATE NOT NULL DEFAULT CURRENT_DATE,
  UNIQUE(firm_id, score_date)
);
CREATE INDEX idx_health_scores_firm ON health_scores(firm_id);

-- User watchlists
CREATE TABLE watchlist (
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  firm_id UUID REFERENCES prop_firms(id) ON DELETE CASCADE,
  priority VARCHAR(20) DEFAULT 'normal',
  added_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, firm_id)
);

-- User alerts
CREATE TABLE user_alerts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  rule_change_id UUID REFERENCES rule_changes(id) ON DELETE CASCADE,
  status VARCHAR(20) DEFAULT 'unread',
  notified_at TIMESTAMPTZ DEFAULT NOW(),
  read_at TIMESTAMPTZ,
  UNIQUE(user_id, rule_change_id)
);
CREATE INDEX idx_user_alerts_user ON user_alerts(user_id, status);

CREATE TABLE subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  stripe_subscription_id VARCHAR(255),
  tier VARCHAR(20),
  status VARCHAR(20),
  current_period_end TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE UNIQUE INDEX idx_subscriptions_user_id ON subscriptions(user_id);
