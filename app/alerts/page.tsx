import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Bell } from "lucide-react";
import { format } from "date-fns";
import { AppHeader } from "@/components/AppHeader";
import { SeverityBadge } from "@/components/HealthBadge";
import { EmptyState } from "@/components/EmptyState";
import { MarkAllReadButton, MarkReadButton } from "@/components/AlertActions";
import { getOrCreateDbUser } from "@/lib/users";
import { listUserAlerts, countUnreadAlerts } from "@/lib/alerts";
import type { AlertStatus, Severity } from "@/lib/types";

export const dynamic = "force-dynamic";

const STATUSES: { value: AlertStatus | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "unread", label: "Unread" },
  { value: "read", label: "Read" },
];
const SEVERITIES: { value: Severity | "all"; label: string }[] = [
  { value: "all", label: "Any" },
  { value: "critical", label: "Critical" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

export default async function AlertsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; severity?: string }>;
}) {
  const { userId } = await auth();
  if (!userId) redirect("/auth/sign-in");

  const sp = await searchParams;
  const statusFilter = STATUSES.find((s) => s.value === sp.status)?.value ?? "all";
  const severityFilter = SEVERITIES.find((s) => s.value === sp.severity)?.value ?? "all";

  const user = await getOrCreateDbUser();
  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50">
        <AppHeader />
        <main className="max-w-4xl mx-auto px-4 py-10">
          <EmptyState
            icon={<Bell className="w-10 h-10" />}
            title="Database not configured"
            description="Set DATABASE_URL to enable alerts."
          />
        </main>
      </div>
    );
  }

  const [alerts, unread] = await Promise.all([
    listUserAlerts({
      userId: user.id,
      status: statusFilter === "all" ? undefined : statusFilter,
      severity: severityFilter === "all" ? undefined : severityFilter,
      limit: 100,
    }),
    countUnreadAlerts(user.id),
  ]);

  return (
    <div className="min-h-screen bg-gray-50">
      <AppHeader unreadAlerts={unread} />
      <main className="max-w-4xl mx-auto px-4 py-10">
        <div className="flex items-end justify-between mb-6 gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Alerts</h1>
            <p className="text-gray-600 text-sm mt-1">
              {unread} unread · {alerts.length} shown
            </p>
          </div>
          {unread > 0 && <MarkAllReadButton />}
        </div>

        <form className="flex flex-wrap gap-3 mb-6">
          <select
            name="status"
            defaultValue={statusFilter}
            className="border border-gray-200 rounded-lg text-sm px-3 py-2 bg-white"
          >
            {STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <select
            name="severity"
            defaultValue={severityFilter}
            className="border border-gray-200 rounded-lg text-sm px-3 py-2 bg-white"
          >
            {SEVERITIES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <button className="bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-800">
            Apply
          </button>
        </form>

        {alerts.length === 0 ? (
          <EmptyState
            icon={<Bell className="w-10 h-10" />}
            title="No alerts"
            description="Once a firm on your watchlist changes a rule, you'll see it here."
            action={
              <Link
                href="/firms"
                className="inline-flex items-center bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-800"
              >
                Browse firms
              </Link>
            }
          />
        ) : (
          <ul className="bg-white border border-gray-100 rounded-2xl divide-y divide-gray-100">
            {alerts.map((a) => (
              <li
                key={a.id}
                className={`p-5 flex items-start gap-3 ${a.status === "unread" ? "bg-green-50/30" : ""}`}
              >
                <SeverityBadge severity={a.severity} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <Link
                      href={`/firms/${a.firm_slug}`}
                      className="font-medium text-gray-900 hover:underline"
                    >
                      {a.firm_name}
                    </Link>
                    <span className="text-xs text-gray-500">{a.field_changed ?? a.change_type}</span>
                    <span className="text-xs text-gray-400 ml-auto">
                      {format(new Date(a.detected_at), "MMM d, h:mm a")}
                    </span>
                  </div>
                  {a.ai_summary && <p className="text-sm text-gray-700 mt-1">{a.ai_summary}</p>}
                  {(a.old_value || a.new_value) && (
                    <p className="text-xs text-gray-500 mt-2">
                      <span className="line-through">{a.old_value ?? "—"}</span>
                      {" → "}
                      <span className="font-medium text-gray-700">{a.new_value ?? "—"}</span>
                    </p>
                  )}
                  {a.status === "unread" && (
                    <div className="mt-2">
                      <MarkReadButton alertId={a.id} />
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
