import { NextResponse } from "next/server";
import { features } from "@/lib/env";
import { query } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const checks: Record<string, "ok" | "skipped" | "error"> = {
    server: "ok",
    database: "skipped",
    stripe: features.stripe ? "ok" : "skipped",
    email: features.email ? "ok" : "skipped",
  };

  if (features.database) {
    try {
      await query("SELECT 1");
      checks.database = "ok";
    } catch {
      checks.database = "error";
    }
  }

  const allOk = Object.values(checks).every((v) => v !== "error");
  return NextResponse.json(
    { status: allOk ? "ok" : "degraded", checks, timestamp: new Date().toISOString() },
    { status: allOk ? 200 : 503 },
  );
}
