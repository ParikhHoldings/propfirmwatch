# PropFirmWatch

Real-time prop firm rule change alerts and health monitoring for retail prop traders.

**GitHub:** https://github.com/ParikhHoldings/propfirmwatch
**Pricing:** $29 Trader / $49 Pro

---

## Stack

- **Next.js 15** (App Router) + **TypeScript** + **Tailwind CSS**
- **Clerk** for authentication
- **PostgreSQL** (`pg`) for data
- **Stripe** for subscriptions (checkout + customer portal + webhook)
- **Resend** for transactional email
- **Zod** for input validation
- **Svix** for webhook signature verification

## Features

- Landing page, sign-in / sign-up, protected dashboard
- Firms directory with search, sort, and health filter
- Firm detail page with rule-change history
- Watchlist (with per-tier limits)
- Alerts feed with severity filtering and read/unread state
- Side-by-side firm comparison (Pro)
- Stripe subscription with 14-day trial, billing portal, and webhook-driven tier sync
- Clerk webhook that mirrors users into PostgreSQL
- `/api/health` liveness probe
- Robots, sitemap, OG/Twitter metadata, security headers, custom 404/error pages
- In-memory rate limiting on writeable endpoints

## Getting Started

### 1. Install

```bash
npm install
```

### 2. Configure environment

Copy `.env.local.example` to `.env.local` and fill in real values:

```bash
cp .env.local.example .env.local
```

The minimum required for the app to run is `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and
`CLERK_SECRET_KEY`. Database, Stripe, and Resend are optional at boot — features
that depend on them will surface a clear "not configured" message until set.

### 3. Set up the database

Point `DATABASE_URL` at a Postgres instance (Railway, Supabase, Neon, etc.) and run:

```bash
psql "$DATABASE_URL" -f database/schema.sql
psql "$DATABASE_URL" -f database/migrations/0001_constraints.sql
psql "$DATABASE_URL" -f database/seed.sql
```

`seed.sql` is idempotent (`ON CONFLICT (slug) DO UPDATE`) so it's safe to re-run.

### 4. Configure webhooks

**Clerk** → Dashboard → Webhooks → Add endpoint
`https://<your-domain>/api/webhooks/clerk`. Subscribe to `user.created`,
`user.updated`, `user.deleted`. Copy the signing secret into `CLERK_WEBHOOK_SECRET`.

**Stripe** → Dashboard → Developers → Webhooks
`https://<your-domain>/api/webhooks/stripe`. Subscribe to:
- `checkout.session.completed`
- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`

Copy the signing secret into `STRIPE_WEBHOOK_SECRET`. Create two recurring
prices ($29 monthly, $49 monthly) and put their IDs in `STRIPE_PRICE_TRADER` and
`STRIPE_PRICE_PRO`.

For local Stripe testing:
```bash
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

### 5. Run

```bash
npm run dev      # http://localhost:3000
npm run build    # production build
npm run start    # serve production build
npm run lint     # ESLint
```

## Project Layout

```
app/
  api/
    health/              GET    liveness probe
    webhooks/clerk/      POST   sync users into Postgres
    webhooks/stripe/     POST   sync subscriptions into Postgres
    billing/checkout/    POST   create Stripe checkout session
    billing/portal/      POST   create Stripe customer portal link
    firms/               GET    list firms (search/sort/filter)
    firms/[slug]/        GET    firm detail + recent changes
    watchlist/           GET/POST/DELETE
    alerts/              GET/PATCH
  auth/sign-in/, auth/sign-up/        Clerk hosted UI
  dashboard/             Authed home with stats, recent alerts, watchlist
  firms/, firms/[slug]/  Directory + detail pages
  alerts/                Alert feed with filters
  compare/               Side-by-side comparison
  settings/              Subscription management
  error.tsx, not-found.tsx, loading.tsx
  robots.ts, sitemap.ts
components/              Reusable UI (AppHeader, badges, watch toggle, etc.)
database/
  schema.sql             initial DDL
  migrations/0001_constraints.sql   tier/severity checks, indexes, trigger
  seed.sql               50+ firms with health scores
lib/
  env.ts                 zod-validated env + feature flags
  db.ts                  pg pool + query helpers
  api.ts                 route helpers
  rateLimit.ts           in-memory token bucket
  users.ts, firms.ts, watchlist.ts, alerts.ts   data access
  stripe.ts, email.ts    third-party clients
  types.ts               domain types + tier limits
middleware.ts            Clerk route protection
next.config.mjs          security headers, strict mode
```

## Production Checklist

- [x] Security headers (`X-Frame-Options`, HSTS, Referrer-Policy, etc.)
- [x] Custom 404 + error boundary + loading state
- [x] Sitemap + robots
- [x] OG/Twitter metadata
- [x] Rate limiting on write endpoints
- [x] Zod validation on all API request bodies / query params
- [x] Webhook signature verification (Svix for Clerk, Stripe SDK for Stripe)
- [x] Health endpoint that probes the database
- [x] Database constraints + auto-`updated_at` trigger
- [x] Graceful degradation when optional services aren't configured
- [ ] External error monitoring (wire `lib/api.ts` + `app/error.tsx` to Sentry/Datadog)
- [ ] Replace in-memory rate limiter with Upstash/Redis if running multi-region
- [ ] Build out the rules-page scraper (Phase 2 — see below)

## Phase 2 — Data pipeline

The schema, queries, and UI are ready to display rule changes and alerts. To
populate them, build a scheduled job (Vercel Cron / Railway / GitHub Action)
that:

1. Iterates over `prop_firms` and fetches each `rules_page_url`.
2. Hashes the cleaned text; if `firm_snapshots.snapshot_hash` differs from the
   most recent one, store a new snapshot.
3. Diff the structured rules; for each material change insert a `rule_changes`
   row, then fan out a `user_alerts` row for every watcher.
4. Optional: call OpenAI with the diff to write `ai_summary`.
5. Send a digest email through `lib/email.ts`.

A separate weekly job should refresh `health_scores` from TrustPilot, Reddit,
and ForexPeaceArmy and update `prop_firms.health_score`.

## License

Proprietary — © Parikh Holdings.
