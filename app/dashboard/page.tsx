import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { AlertTriangle, Bell, Eye, ArrowRight } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { HealthBadge, SeverityBadge } from "@/components/HealthBadge";
import { EmptyState } from "@/components/EmptyState";
import { features } from "@/lib/env";
import { getOrCreateDbUser } from "@/lib/users";
import { getWatchlist } from "@/lib/watchlist";
import { countUnreadAlerts, listUserAlerts, countRecentRuleChanges } from "@/lib/alerts";
import { format } from "date-fns";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const { userId } = await auth();
  if (!userId) redirect("/auth/sign-in");
  const clerk = await currentUser();
  const firstName = clerk?.firstName || "there";

  const dbUser = await getOrCreateDbUser();
  const tier = dbUser?.subscription_tier ?? "trial";

  const [watchlist, unread, recentAlerts, weeklyChanges] =
    features.database && dbUser
      ? await Promise.all([
          getWatchlist(dbUser.id),
          countUnreadAlerts(dbUser.id),
          listUserAlerts({ userId: dbUser.id, limit: 5 }),
          countRecentRuleChanges(7),
        ])
      : [[], 0, [], 0];

  return (
    <div className="min-h-screen bg-gray-50">
      <AppHeader unreadAlerts={unread} />
      <main className="max-w-6xl mx-auto px-4 py-10">
        <div className="mb-8 flex items-end justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Hey {firstName}</h1>
            <p className="text-gray-600 mt-1">
              {tier === "trial"
                ? "You're on a 14-day free trial."
                : tier === "pro"
                  ? "You're on the Pro plan — full access."
                  : "You're on the Trader plan."}
            </p>
          </div>
          {!features.database && (
            <div className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-3 py-1.5">
              Database not configured — showing static content.
            </div>
          )}
        </div>

        <div className="grid sm:grid-cols-3 gap-6 mb-10">
          {[
            {
              label: "Rule Changes",
              value: weeklyChanges,
              sub: "This week (all firms)",
              icon: <AlertTriangle className="w-5 h-5 text-red-500" />,
            },
            {
              label: "Unread Alerts",
              value: unread,
              sub: "On your watchlist",
              icon: <Bell className="w-5 h-5 text-orange-500" />,
            },
            {
              label: "Watching",
              value: watchlist.length,
              sub: tier === "pro" ? "Unlimited" : `of 5 firms`,
              icon: <Eye className="w-5 h-5 text-green-600" />,
            },
          ].map((s) => (
            <div
              key={s.label}
              className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm text-gray-500">{s.label}</span>
                {s.icon}
              </div>
              <div className="text-3xl font-bold text-gray-900">{s.value}</div>
              <div className="text-xs text-gray-400 mt-1">{s.sub}</div>
            </div>
          ))}
        </div>

        <section className="grid lg:grid-cols-3 gap-6 mb-10">
          <div className="lg:col-span-2 bg-white rounded-xl border border-gray-100">
            <div className="flex items-center justify-between p-5 border-b border-gray-100">
              <h2 className="font-semibold text-gray-900">Recent alerts</h2>
              <Link href="/alerts" className="text-sm text-green-700 hover:text-green-800">
                View all →
              </Link>
            </div>
            {recentAlerts.length === 0 ? (
              <div className="p-8 text-center text-sm text-gray-500">
                No alerts yet. Add firms to your watchlist to start receiving them.
              </div>
            ) : (
              <ul className="divide-y divide-gray-100">
                {recentAlerts.map((a) => (
                  <li key={a.id} className="p-5 flex items-start gap-3">
                    <SeverityBadge severity={a.severity} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline gap-2">
                        <Link
                          href={`/firms/${a.firm_slug}`}
                          className="font-medium text-gray-900 hover:underline"
                        >
                          {a.firm_name}
                        </Link>
                        <span className="text-xs text-gray-400">
                          {format(new Date(a.detected_at), "MMM d, h:mm a")}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mt-1">
                        {a.ai_summary ?? `${a.change_type} — ${a.field_changed ?? ""}`}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="bg-white rounded-xl border border-gray-100">
            <div className="flex items-center justify-between p-5 border-b border-gray-100">
              <h2 className="font-semibold text-gray-900">Watchlist</h2>
              <Link href="/firms" className="text-sm text-green-700 hover:text-green-800">
                Browse →
              </Link>
            </div>
            {watchlist.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={<Eye className="w-8 h-8" />}
                  title="No firms watched"
                  description="Add firms to monitor their rules."
                />
              </div>
            ) : (
              <ul className="divide-y divide-gray-100">
                {watchlist.slice(0, 6).map((f) => (
                  <li key={f.id} className="p-4 flex items-center justify-between">
                    <Link
                      href={`/firms/${f.slug}`}
                      className="text-sm font-medium text-gray-900 hover:underline truncate"
                    >
                      {f.name}
                    </Link>
                    <HealthBadge score={f.health_score} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <div className="bg-green-800 rounded-2xl p-8">
          <div className="flex flex-col md:flex-row items-center gap-6">
            <div className="flex-1">
              <h2 className="text-xl font-bold text-white mb-2">
                {tier === "trial" ? "Upgrade to never miss a change" : "Compare firms side-by-side"}
              </h2>
              <p className="text-green-300 text-sm">
                {tier === "trial"
                  ? "Your trial gives you full Pro access. Pick a plan to keep monitoring after it ends."
                  : "Use Compare to evaluate firms before you fund."}
              </p>
            </div>
            <Link
              href={tier === "trial" ? "/settings" : "/compare"}
              className="shrink-0 inline-flex items-center gap-2 bg-green-400 text-green-900 px-6 py-3 rounded-xl font-semibold hover:bg-green-300 transition-colors"
            >
              {tier === "trial" ? "Choose Plan" : "Open Compare"}
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
