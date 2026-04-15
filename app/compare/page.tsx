import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { BarChart3 } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { HealthBadge } from "@/components/HealthBadge";
import { EmptyState } from "@/components/EmptyState";
import { listFirms, getFirmsByIds } from "@/lib/firms";
import { getOrCreateDbUser } from "@/lib/users";
import { getWatchlist } from "@/lib/watchlist";
import { countUnreadAlerts } from "@/lib/alerts";
import { TIER_LIMITS } from "@/lib/types";

export const dynamic = "force-dynamic";

const MAX_COMPARE = 4;

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string }>;
}) {
  const { userId } = await auth();
  if (!userId) redirect("/auth/sign-in");

  const sp = await searchParams;
  const requestedIds = (sp.ids ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => /^[0-9a-f-]{36}$/i.test(s))
    .slice(0, MAX_COMPARE);

  const user = await getOrCreateDbUser();
  const tier = user?.subscription_tier ?? "trial";
  const limits = TIER_LIMITS[tier];

  const [{ rows: allFirms }, watchlist, selected, unread] = await Promise.all([
    listFirms({ limit: 100 }),
    user ? getWatchlist(user.id) : Promise.resolve([]),
    getFirmsByIds(requestedIds),
    user ? countUnreadAlerts(user.id) : Promise.resolve(0),
  ]);

  if (!limits.comparison) {
    return (
      <div className="min-h-screen bg-gray-50">
        <AppHeader unreadAlerts={unread} />
        <main className="max-w-3xl mx-auto px-4 py-10">
          <EmptyState
            icon={<BarChart3 className="w-10 h-10" />}
            title="Compare is a Pro feature"
            description="Upgrade to compare firms side-by-side."
            action={
              <Link
                href="/settings"
                className="inline-flex items-center bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-800"
              >
                Choose plan
              </Link>
            }
          />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <AppHeader unreadAlerts={unread} />
      <main className="max-w-6xl mx-auto px-4 py-10">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Compare firms</h1>
          <p className="text-gray-600 text-sm mt-1">
            Select up to {MAX_COMPARE} firms to compare side-by-side.
          </p>
        </div>

        <form className="bg-white border border-gray-100 rounded-xl p-4 mb-6">
          <fieldset>
            <legend className="text-sm font-medium text-gray-700 mb-3">Pick firms</legend>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 max-h-64 overflow-y-auto">
              {allFirms.map((f) => {
                const checked = requestedIds.includes(f.id);
                const watching = watchlist.some((w) => w.id === f.id);
                return (
                  <label
                    key={f.id}
                    className={`flex items-center gap-2 text-sm border rounded-md px-3 py-2 cursor-pointer ${
                      checked
                        ? "bg-green-50 border-green-300"
                        : "bg-white border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    <input
                      type="checkbox"
                      name="ids"
                      value={f.id}
                      defaultChecked={checked}
                      className="rounded"
                    />
                    <span className="truncate">{f.name}</span>
                    {watching && <span className="text-[10px] text-green-700">★</span>}
                  </label>
                );
              })}
            </div>
          </fieldset>
          <div className="mt-4 flex gap-3">
            <button
              type="submit"
              formMethod="get"
              className="bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-800"
            >
              Compare
            </button>
            {requestedIds.length > 0 && (
              <Link
                href="/compare"
                className="text-sm text-gray-500 hover:text-gray-700 self-center"
              >
                Clear
              </Link>
            )}
          </div>
        </form>

        {selected.length === 0 ? (
          <EmptyState
            icon={<BarChart3 className="w-10 h-10" />}
            title="Pick some firms to compare"
            description="Use the form above. The view is best with 2 to 4 firms."
          />
        ) : (
          <div className="bg-white border border-gray-100 rounded-2xl overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left bg-gray-50 border-b border-gray-100 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Attribute</th>
                  {selected.map((f) => (
                    <th key={f.id} className="px-4 py-3 font-medium text-gray-900">
                      <Link href={`/firms/${f.slug}`} className="hover:underline">
                        {f.name}
                      </Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                <Row
                  label="Health"
                  values={selected.map((f) => <HealthBadge key={f.id} score={f.health_score} />)}
                />
                <Row
                  label="Trustpilot"
                  values={selected.map((f) =>
                    f.trustpilot_rating ? `${f.trustpilot_rating} (${f.trustpilot_count})` : "—",
                  )}
                />
                <Row
                  label="Payout split"
                  values={selected.map((f) => `${f.payout_split_min ?? "—"}–${f.payout_split_max ?? "—"}%`)}
                />
                <Row label="Payout cadence" values={selected.map((f) => f.payout_frequency ?? "—")} />
                <Row
                  label="News trading"
                  values={selected.map((f) =>
                    f.news_trading_allowed === null ? "—" : f.news_trading_allowed ? "Allowed" : "Banned",
                  )}
                />
                <Row
                  label="Weekend holding"
                  values={selected.map((f) =>
                    f.weekend_holding_allowed === null ? "—" : f.weekend_holding_allowed ? "Allowed" : "Banned",
                  )}
                />
                <Row
                  label="EAs"
                  values={selected.map((f) =>
                    f.ea_allowed === null ? "—" : f.ea_allowed ? "Allowed" : "Banned",
                  )}
                />
                <Row
                  label="HFT"
                  values={selected.map((f) =>
                    f.hft_allowed === null ? "—" : f.hft_allowed ? "Allowed" : "Banned",
                  )}
                />
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}

function Row({ label, values }: { label: string; values: React.ReactNode[] }) {
  return (
    <tr>
      <td className="px-4 py-3 text-xs uppercase text-gray-500 font-medium">{label}</td>
      {values.map((v, i) => (
        <td key={i} className="px-4 py-3 text-gray-900">
          {v}
        </td>
      ))}
    </tr>
  );
}
