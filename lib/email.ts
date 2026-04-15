import { Resend } from "resend";
import { features, requireEnv, serverEnv } from "./env";

let _resend: Resend | null = null;

function getResend(): Resend {
  if (_resend) return _resend;
  const { RESEND_API_KEY } = requireEnv("RESEND_API_KEY");
  _resend = new Resend(RESEND_API_KEY);
  return _resend;
}

export type EmailPayload = {
  to: string;
  subject: string;
  html: string;
  text?: string;
};

/**
 * Sends a transactional email. No-ops gracefully in environments where Resend
 * is not configured so the rest of the app keeps working.
 */
export async function sendEmail(payload: EmailPayload): Promise<{ sent: boolean; id?: string }> {
  if (!features.email) {
    // eslint-disable-next-line no-console
    console.warn("[email] RESEND_API_KEY / RESEND_FROM_EMAIL not set — skipping send", {
      to: payload.to,
      subject: payload.subject,
    });
    return { sent: false };
  }
  const from = serverEnv.RESEND_FROM_EMAIL!;
  const res = await getResend().emails.send({
    from,
    to: payload.to,
    subject: payload.subject,
    html: payload.html,
    text: payload.text,
  });
  if (res.error) throw new Error(`Resend error: ${res.error.message}`);
  return { sent: true, id: res.data?.id };
}
