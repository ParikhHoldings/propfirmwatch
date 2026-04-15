import { auth } from "@clerk/nextjs/server";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { ExternalLink, ArrowLeft } from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import { AppHeader } from "@/components/AppHeader";
import { HealthBadge, SeverityBadge } from "@/components/HealthBadge";
import { WatchToggle } from "@/components/WatchToggle";
import { getFirmBySlug, getRecentRuleChanges } from "@/lib/firms";
import { getOrCreateDbUser } from "@/lib/users";
import { isWatching } from "@/lib/watchlist";
import { countUnreadAlerts } from "@/lib/alerts";

export const dynamic = "force-dynamic";

export default async function FirmDetail({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { userId } = await auth();
  if (!userId) redirect("/auth/sign-in");

  const { slug } = await params;
  const firm = await getFirmBySlug(slug);
  if (!firm) notFound();

  const user = await getOrCreateDbUser();
  const [watching, changes, unread] = await Promise.all([
    user ? isWatching(user.id, firm.id) : Promise.resolve(false),
    getRecentRuleChanges(firm.id, 25),
    user ? countUnreadAlerts(user.id) : Promise.resolve(0),
  ]);

  const Stat = ({ label, value }: { label: string; value: React.ReactNode }) => (
    <div>
      <div className="text-xs uppercase text-gray-500 font-medium">{label}</div>
      <div className="text-sm text-gray-900 mt-1">{value}</div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <AppHeader unreadAlerts={unread} />
      <main className="max-w-5xl mx-auto px-4 py-10">
        <Link
          href="/firms"
          className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          All firms
        </Link>

        <div className="bg-white border border-gray-100 rounded-2xl p-6 mb-6">
          <div className="flex items-start justify-between flex-wrap gap-4 mb-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{firm.name}</h1>
              <div className="flex items-center gap-2 mt-2">
                <HealthBadge score={firm.health_score} />
                {firm.trustpilot_rating && (
                  <span className="text-xs text-gray-500">
                    Trustpilot {firm.trustpilot_rating} ({firm.trustpilot_count?.toLocaleString()}{" "}
                    reviews)
                  </span>
                )}
              </div>
              {firm.website && (
                <a
                  href={firm.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm text-green-700 hover:text-green-800 mt-2"
                >
                  Visit site <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
            <WatchToggle firmId={firm.id} initiallyWatching={watching} size="md" />
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t border-gray-100">
            <Stat
              label="Payout split"
              value={`${firm.payout_split_min ?? "—"}–${firm.payout_split_max ?? "—"}%`}
            />
            <Stat label="Payout cadence" value={firm.payout_frequency ?? "—"} />
            <Stat
              label="News trading"
              value={firm.news_trading_allowed === null ? "—" : firm.news_trading_allowed ? "Allowed" : "Banned"}
            />
            <Stat
              label="EAs"
              value={firm.ea_allowed === null ? "—" : firm.ea_allowed ? "Allowed" : "Banned"}
            />
            <Stat
              label="Weekend holding"
              value={
                firm.weekend_holding_allowed === null
                  ? "—"
                  : firm.weekend_holding_allowed
                    ? "Allowed"
                    : "Banned"
              }
            />
            <Stat
              label="HFT"
              value={firm.hft_allowed === null ? "—" : firm.hft_allowed ? "Allowed" : "Banned"}
            />
            <Stat label="Min payout" value={firm.payout_min_threshold ? `$${firm.payout_min_threshold}` : "—"} />
            <Stat
              label="Last scraped"
              value={firm.last_scraped_at ? formatDistanceToNow(new Date(firm.last_scraped_at), { addSuffix: true }) : "—"}
            />
          </div>
        </div>

        <div className="bg-white border border-gray-100 rounded-2xl">
          <div className="p-5 border-b border-gray-100">
            <h2 className="font-semibold text-gray-900">Recent rule changes</h2>
            <p className="text-sm text-gray-500">Detected by our weekly scraper.</p>
          </div>
          {changes.length === 0 ? (
            <div className="p-8 text-center text-sm text-gray-500">
              No rule changes detected yet.
            </div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {changes.map((c) => (
                <li key={c.id} className="p-5 flex items-start gap-3">
                  <SeverityBadge severity={c.severity} />
                  <div className="flex-1">
                    <div className="flex items-baseline gap-2">
                      <span className="font-medium text-gray-900">
                        {c.field_changed ?? c.change_type}
                      </span>
                      <span className="text-xs text-gray-400">
                        {format(new Date(c.detected_at), "MMM d, yyyy")}
                      </span>
                    </div>
                    {c.ai_summary && (
                      <p className="text-sm text-gray-600 mt-1">{c.ai_summary}</p>
                    )}
                    {(c.old_value || c.new_value) && (
                      <p className="text-xs text-gray-500 mt-2">
                        <span className="line-through">{c.old_value ?? "—"}</span>
                        {" → "}
                        <span className="font-medium text-gray-700">{c.new_value ?? "—"}</span>
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </div>
  );
}
