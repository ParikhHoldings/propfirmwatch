import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { CheckCircle, XCircle } from "lucide-react";
import { format } from "date-fns";
import { AppHeader } from "@/components/AppHeader";
import { CheckoutButton, PortalButton } from "@/components/BillingButtons";
import { getOrCreateDbUser } from "@/lib/users";
import { queryOne } from "@/lib/db";
import { features } from "@/lib/env";
import { countUnreadAlerts } from "@/lib/alerts";
import type { SubscriptionStatus, SubscriptionTier } from "@/lib/types";

export const dynamic = "force-dynamic";

type SubRow = {
  tier: SubscriptionTier;
  status: SubscriptionStatus;
  current_period_end: Date | null;
  stripe_subscription_id: string | null;
};

const PLANS = [
  {
    tier: "trader" as const,
    name: "Trader",
    price: "$29",
    blurb: "Monitor 5 firms.",
    features: [
      "Email alerts on rule changes",
      "Firm health scores",
      "AI change summaries",
      "Watchlist (5 firms)",
      "Weekly digest",
    ],
  },
  {
    tier: "pro" as const,
    name: "Pro",
    price: "$49",
    blurb: "Monitor every firm we track.",
    features: [
      "Everything in Trader",
      "Unlimited watchlist",
      "Real-time alerts",
      "Compare tool",
      "Health decline alerts",
      "Historical archive",
    ],
  },
];

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string }>;
}) {
  const { userId } = await auth();
  if (!userId) redirect("/auth/sign-in");

  const sp = await searchParams;
  const user = await getOrCreateDbUser();
  const tier = user?.subscription_tier ?? "trial";
  const sub = user
    ? await queryOne<SubRow>(
        `SELECT tier, status, current_period_end, stripe_subscription_id FROM subscriptions WHERE user_id = $1`,
        [user.id],
      )
    : null;
  const unread = user ? await countUnreadAlerts(user.id) : 0;

  return (
    <div className="min-h-screen bg-gray-50">
      <AppHeader unreadAlerts={unread} />
      <main className="max-w-3xl mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Settings</h1>
        <p className="text-gray-600 text-sm mb-8">
          Manage your subscription and account details.
        </p>

        {sp.checkout === "success" && (
          <div className="mb-6 flex items-start gap-2 bg-green-50 border border-green-200 text-green-800 rounded-lg px-4 py-3">
            <CheckCircle className="w-5 h-5 mt-0.5" />
            <div>
              <div className="font-medium">Subscription started</div>
              <div className="text-sm">
                You should see your new tier reflected here within a few seconds.
              </div>
            </div>
          </div>
        )}
        {sp.checkout === "cancel" && (
          <div className="mb-6 flex items-start gap-2 bg-gray-50 border border-gray-200 text-gray-700 rounded-lg px-4 py-3">
            <XCircle className="w-5 h-5 mt-0.5" />
            <div>
              <div className="font-medium">Checkout cancelled</div>
              <div className="text-sm">No charges were made.</div>
            </div>
          </div>
        )}

        <section className="bg-white border border-gray-100 rounded-2xl p-6 mb-8">
          <h2 className="font-semibold text-gray-900 mb-3">Current plan</h2>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold text-gray-900 capitalize">{tier}</div>
              {sub?.current_period_end && (
                <div className="text-sm text-gray-500 mt-1">
                  Renews {format(new Date(sub.current_period_end), "MMM d, yyyy")} ·{" "}
                  <span className="capitalize">{sub.status}</span>
                </div>
              )}
              {tier === "trial" && user?.trial_ends_at && (
                <div className="text-sm text-gray-500 mt-1">
                  Trial ends {format(new Date(user.trial_ends_at), "MMM d, yyyy")}
                </div>
              )}
            </div>
            {sub?.stripe_subscription_id && features.stripe && (
              <PortalButton className="bg-gray-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-800" />
            )}
          </div>
        </section>

        <section>
          <h2 className="font-semibold text-gray-900 mb-3">
            {tier === "trial" ? "Choose a plan" : "Change plan"}
          </h2>
          {!features.stripe && (
            <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded px-3 py-2 mb-4">
              Billing is not configured. Set <code>STRIPE_SECRET_KEY</code>,{" "}
              <code>STRIPE_PRICE_TRADER</code>, and <code>STRIPE_PRICE_PRO</code> to enable
              checkout.
            </p>
          )}
          <div className="grid sm:grid-cols-2 gap-4">
            {PLANS.map((plan) => {
              const current = tier === plan.tier;
              return (
                <div
                  key={plan.tier}
                  className={`rounded-2xl p-6 border ${
                    current ? "border-green-600 bg-green-50" : "border-gray-200 bg-white"
                  }`}
                >
                  <div className="text-sm font-medium text-gray-500">{plan.name}</div>
                  <div className="text-3xl font-bold text-gray-900 mt-1">
                    {plan.price}
                    <span className="text-sm font-normal text-gray-500"> / mo</span>
                  </div>
                  <p className="text-sm text-gray-600 mt-1">{plan.blurb}</p>
                  <ul className="space-y-2 my-5">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-sm text-gray-700">
                        <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 shrink-0" />
                        {f}
                      </li>
                    ))}
                  </ul>
                  {current ? (
                    <span className="inline-block text-sm text-green-700 font-medium">
                      Current plan
                    </span>
                  ) : features.stripe ? (
                    <CheckoutButton
                      tier={plan.tier}
                      className="block w-full text-center bg-green-700 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-green-800"
                    >
                      Choose {plan.name}
                    </CheckoutButton>
                  ) : (
                    <button
                      disabled
                      className="block w-full text-center bg-gray-200 text-gray-500 py-2.5 rounded-lg text-sm font-medium cursor-not-allowed"
                    >
                      Billing disabled
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
