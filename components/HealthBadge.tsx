export function HealthBadge({ score }: { score: number }) {
  const tier =
    score >= 80 ? "good" : score >= 60 ? "ok" : score >= 40 ? "warn" : "bad";
  const cls = {
    good: "bg-green-100 text-green-800 border-green-200",
    ok: "bg-lime-100 text-lime-800 border-lime-200",
    warn: "bg-amber-100 text-amber-800 border-amber-200",
    bad: "bg-red-100 text-red-800 border-red-200",
  }[tier];
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-xs font-semibold ${cls}`}
      aria-label={`Health score ${score} of 100`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
      {score}
    </span>
  );
}

export function SeverityBadge({ severity }: { severity: string }) {
  const cls =
    {
      critical: "bg-red-600 text-white",
      high: "bg-red-100 text-red-800 border border-red-200",
      medium: "bg-amber-100 text-amber-800 border border-amber-200",
      low: "bg-gray-100 text-gray-700 border border-gray-200",
    }[severity] ?? "bg-gray-100 text-gray-700";
  return (
    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${cls}`}>
      {severity}
    </span>
  );
}
