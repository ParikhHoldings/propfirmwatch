import { NextResponse } from "next/server";
import { getFirmBySlug, getRecentRuleChanges } from "@/lib/firms";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const firm = await getFirmBySlug(slug);
  if (!firm) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const changes = await getRecentRuleChanges(firm.id, 20);
  return NextResponse.json({ firm, changes });
}
