"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, CheckCheck } from "lucide-react";

export function MarkAllReadButton() {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          await fetch("/api/alerts", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ all: true }),
          });
          router.refresh();
        })
      }
      className="inline-flex items-center gap-1.5 text-sm text-green-700 hover:text-green-800 disabled:opacity-50"
    >
      <CheckCheck className="w-4 h-4" />
      {pending ? "Marking…" : "Mark all read"}
    </button>
  );
}

export function MarkReadButton({ alertId }: { alertId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          await fetch("/api/alerts", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ alertId }),
          });
          router.refresh();
        })
      }
      className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700 disabled:opacity-50"
    >
      <Check className="w-3.5 h-3.5" />
      Mark read
    </button>
  );
}
