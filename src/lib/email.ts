import { Resend } from "resend";

export interface OutgoingEmail {
  to: string[];
  subject: string;
  text: string;
  html: string;
}

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.ALERT_FROM_EMAIL && process.env.ALERT_RECIPIENTS);
}

export function alertRecipients(): string[] {
  return (process.env.ALERT_RECIPIENTS ?? "")
    .split(",")
    .map((email) => email.trim())
    .filter(Boolean);
}

/**
 * Sends via Resend when configured; otherwise logs and returns without
 * sending, so the digest route still runs end-to-end in local dev without
 * real credentials (same fallback spirit as the sample-data data source).
 */
export async function sendEmail(email: Omit<OutgoingEmail, "to">): Promise<{ sent: boolean }> {
  const to = alertRecipients();

  if (!isEmailConfigured() || to.length === 0) {
    console.log(`[email] not configured, skipping send: ${email.subject}`);
    return { sent: false };
  }

  const resend = new Resend(process.env.RESEND_API_KEY);
  await resend.emails.send({
    from: process.env.ALERT_FROM_EMAIL as string,
    to,
    subject: email.subject,
    text: email.text,
    html: email.html,
  });

  return { sent: true };
}
