import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { z } from "zod";
import { getOrCreateDbUser } from "@/lib/users";
import { listUserAlerts, markAllAlertsRead, markAlertRead } from "@/lib/alerts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const querySchema = z.object({
  status: z.enum(["unread", "read", "dismissed"]).optional(),
  severity: z.enum(["critical", "high", "medium", "low"]).optional(),
  limit: z.coerce.number().min(1).max(100).optional(),
});

const patchSchema = z.object({
  alertId: z.string().uuid().optional(),
  all: z.boolean().optional(),
});

async function authedUser() {
  const { userId } = await auth();
  if (!userId) return null;
  return getOrCreateDbUser();
}

export async function GET(req: Request) {
  const user = await authedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const parsed = querySchema.safeParse(Object.fromEntries(url.searchParams));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid query", issues: parsed.error.issues }, { status: 400 });
  }
  const items = await listUserAlerts({ userId: user.id, ...parsed.data });
  return NextResponse.json({ items });
}

export async function PATCH(req: Request) {
  const user = await authedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }
  if (parsed.data.all) {
    await markAllAlertsRead(user.id);
  } else if (parsed.data.alertId) {
    await markAlertRead(user.id, parsed.data.alertId);
  } else {
    return NextResponse.json({ error: "Provide alertId or all=true" }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
