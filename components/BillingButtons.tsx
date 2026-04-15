"use client";

import { useState, useTransition } from "react";

export function CheckoutButton({
  tier,
  className,
  children,
}: {
  tier: "trader" | "pro";
  className?: string;
  children: React.ReactNode;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(null);
            const res = await fetch("/api/billing/checkout", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ tier }),
            });
            if (!res.ok) {
              const body = (await res.json().catch(() => ({}))) as { error?: string };
              setError(body.error ?? "Checkout failed");
              return;
            }
            const { url } = (await res.json()) as { url: string };
            if (url) window.location.assign(url);
          })
        }
        className={className}
      >
        {pending ? "Loading…" : children}
      </button>
      {error && <p className="text-xs text-red-600 mt-2">{error}</p>}
    </>
  );
}

export function PortalButton({ className }: { className?: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(null);
            const res = await fetch("/api/billing/portal", { method: "POST" });
            if (!res.ok) {
              const body = (await res.json().catch(() => ({}))) as { error?: string };
              setError(body.error ?? "Could not open portal");
              return;
            }
            const { url } = (await res.json()) as { url: string };
            if (url) window.location.assign(url);
          })
        }
        className={className}
      >
        {pending ? "Loading…" : "Manage billing"}
      </button>
      {error && <p className="text-xs text-red-600 mt-2">{error}</p>}
    </>
  );
}
