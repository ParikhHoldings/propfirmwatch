"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";

export function WatchToggle({
  firmId,
  initiallyWatching,
  size = "sm",
}: {
  firmId: string;
  initiallyWatching: boolean;
  size?: "sm" | "md";
}) {
  const router = useRouter();
  const [watching, setWatching] = useState(initiallyWatching);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const toggle = () => {
    setError(null);
    const next = !watching;
    setWatching(next);
    startTransition(async () => {
      try {
        const res = next
          ? await fetch("/api/watchlist", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ firmId }),
            })
          : await fetch(`/api/watchlist?firmId=${encodeURIComponent(firmId)}`, {
              method: "DELETE",
            });
        if (!res.ok) {
          const body = (await res.json().catch(() => ({}))) as { error?: string };
          setWatching(!next);
          setError(body.error ?? `Request failed (${res.status})`);
          return;
        }
        router.refresh();
      } catch (err) {
        setWatching(!next);
        setError(err instanceof Error ? err.message : "Request failed");
      }
    });
  };

  const cls =
    size === "md"
      ? "px-4 py-2 text-sm rounded-lg"
      : "px-3 py-1 text-xs rounded-md";

  return (
    <div className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        aria-pressed={watching}
        className={`inline-flex items-center gap-1.5 font-medium border transition-colors ${cls} ${
          watching
            ? "bg-green-50 text-green-800 border-green-200 hover:bg-green-100"
            : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
        } ${pending ? "opacity-60" : ""}`}
      >
        {watching ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
        {watching ? "Watching" : "Watch"}
      </button>
      {error && <span className="text-xs text-red-600 max-w-[200px] text-right">{error}</span>}
    </div>
  );
}
