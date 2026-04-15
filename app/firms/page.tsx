import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { Search, Eye } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { HealthBadge } from "@/components/HealthBadge";
import { WatchToggle } from "@/components/WatchToggle";
import { EmptyState } from "@/components/EmptyState";
import { listFirms } from "@/lib/firms";
import { getOrCreateDbUser } from "@/lib/users";
import { getWatchlist } from "@/lib/watchlist";
import { countUnreadAlerts } from "@/lib/alerts";
import { features } from "@/lib/env";

export const dynamic = "force-dynamic";

const SORTS = [
  { value: "health_desc", label: "Highest health" },
  { value: "health_asc", label: "Lowest health" },
  { value: "name_asc", label: "Name (A–Z)" },
  { value: "recent_change", label: "Recently updated" },
] as const;

type SortKey = (typeof SORTS)[number]["value"];

export default async function FirmsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; sort?: string; minHealth?: string }>;
}) {
  const { userId } = await auth();
  if (!userId) redirect("/auth/sign-in");

  const sp = await searchParams;
  const q = sp.q?.trim() || undefined;
  const sortParam = sp.sort && SORTS.some((s) => s.value === sp.sort) ? (sp.sort as SortKey) : "health_desc";
  const minHealth = sp.minHealth ? Math.max(0, Math.min(100, Number(sp.minHealth))) : undefined;

  const user = await getOrCreateDbUser();
  const [{ rows: firms, total }, watchlist, unread] = await Promise.all([
    listFirms({ search: q, sort: sortParam, minHealth, limit: 100 }),
    user ? getWatchlist(user.id) : Promise.resolve([]),
    user ? countUnreadAlerts(user.id) : Promise.resolve(0),
  ]);
  const watchedIds = new Set(watchlist.map((f) => f.id));

  return (
    <div className="min-h-screen bg-gray-50">
      <AppHeader unreadAlerts={unread} />
      <main className="max-w-6xl mx-auto px-4 py-10">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Prop Firms</h1>
          <p className="text-gray-600 mt-1 text-sm">
            {total} firms tracked. Add the ones you trade with to your watchlist.
          </p>
        </div>

        <form className="bg-white border border-gray-100 rounded-xl p-4 mb-6 flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              name="q"
              defaultValue={q ?? ""}
              placeholder="Search firms…"
              className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-600/30 focus:border-green-600"
            />
          </div>
          <select
            name="sort"
            defaultValue={sortParam}
            className="border border-gray-200 rounded-lg text-sm px-3 py-2 bg-white"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <select
            name="minHealth"
            defaultValue={minHealth?.toString() ?? ""}
            className="border border-gray-200 rounded-lg text-sm px-3 py-2 bg-white"
          >
            <option value="">Any health</option>
            <option value="80">80+ (Strong)</option>
            <option value="60">60+ (Stable)</option>
            <option value="40">40+ (Watch)</option>
          </select>
          <button
            type="submit"
            className="bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-800"
          >
            Filter
          </button>
        </form>

        {firms.length === 0 ? (
          <EmptyState
            icon={<Eye className="w-10 h-10" />}
            title={features.database ? "No firms match" : "Database not configured"}
            description={
              features.database
                ? "Try adjusting your search or filters."
                : "Set DATABASE_URL and run database/seed.sql to load the firm directory."
            }
          />
        ) : (
          <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100 text-left text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Firm</th>
                  <th className="px-4 py-3 font-medium">Health</th>
                  <th className="px-4 py-3 font-medium hidden md:table-cell">Payout split</th>
                  <th className="px-4 py-3 font-medium hidden lg:table-cell">News</th>
                  <th className="px-4 py-3 font-medium hidden lg:table-cell">EAs</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {firms.map((f) => (
                  <tr key={f.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <Link
                        href={`/firms/${f.slug}`}
                        className="font-medium text-gray-900 hover:underline"
                      >
                        {f.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <HealthBadge score={f.health_score} />
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell text-gray-600">
                      {f.payout_split_min ?? "—"}–{f.payout_split_max ?? "—"}%
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell text-gray-600">
                      {f.news_trading_allowed === null
                        ? "—"
                        : f.news_trading_allowed
                          ? "Allowed"
                          : "Banned"}
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell text-gray-600">
                      {f.ea_allowed === null ? "—" : f.ea_allowed ? "Allowed" : "Banned"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <WatchToggle firmId={f.id} initiallyWatching={watchedIds.has(f.id)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
