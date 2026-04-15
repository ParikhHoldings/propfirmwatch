import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { Webhook } from "svix";
import { requireEnv } from "@/lib/env";
import { deleteUserByClerkId, upsertUserFromClerk } from "@/lib/users";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ClerkEmail = { id: string; email_address: string };
type ClerkUser = {
  id: string;
  email_addresses: ClerkEmail[];
  primary_email_address_id: string | null;
};
type ClerkEvent =
  | { type: "user.created" | "user.updated"; data: ClerkUser }
  | { type: "user.deleted"; data: { id: string; deleted?: boolean } }
  | { type: string; data: unknown };

export async function POST(req: Request) {
  const { CLERK_WEBHOOK_SECRET } = requireEnv("CLERK_WEBHOOK_SECRET");

  const hdrs = await headers();
  const svixId = hdrs.get("svix-id");
  const svixTimestamp = hdrs.get("svix-timestamp");
  const svixSignature = hdrs.get("svix-signature");
  if (!svixId || !svixTimestamp || !svixSignature) {
    return NextResponse.json({ error: "Missing svix headers" }, { status: 400 });
  }

  const body = await req.text();
  let event: ClerkEvent;
  try {
    const wh = new Webhook(CLERK_WEBHOOK_SECRET);
    event = wh.verify(body, {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
    }) as ClerkEvent;
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  try {
    if (event.type === "user.created" || event.type === "user.updated") {
      const user = event.data as ClerkUser;
      const email =
        user.email_addresses.find((e) => e.id === user.primary_email_address_id)
          ?.email_address ?? user.email_addresses[0]?.email_address;
      if (email) {
        await upsertUserFromClerk({ clerkId: user.id, email });
      }
    } else if (event.type === "user.deleted") {
      const data = event.data as { id: string };
      if (data.id) await deleteUserByClerkId(data.id);
    }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error("[clerk-webhook] handler failed:", err);
    return NextResponse.json({ error: "Handler failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
