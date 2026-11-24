import { Resend } from "resend";

export interface OutgoingEmail {
  to: string[];
  subject: string;
  text: string;
  html: string;
}

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.ALERT_FROM_EMAIL);
}

/** Fallback recipients for local/dev use before accounts exist — see sendEmail. */
export function defaultAlertRecipients(): string[] {
  return (process.env.ALERT_RECIPIENTS ?? "")
    .split(",")
    .map((email) => email.trim())
    .filter(Boolean);
}

/**
 * Sends via Resend when configured; otherwise logs and returns without
 * sending, so the digest route still runs end-to-end in local dev without
 * real credentials (same fallback spirit as the sample-data data source).
 *
 * `to` is the per-organization recipient list once accounts exist (the
 * cron route passes each org's own members); omit it to fall back to the
 * single global `ALERT_RECIPIENTS` env var from before multi-tenancy.
 */
export async function sendEmail(email: Omit<OutgoingEmail, "to"> & { to?: string[] }): Promise<{ sent: boolean }> {
  const to = email.to ?? defaultAlertRecipients();

  if (!isEmailConfigured() || to.length === 0) {
    console.log(`[email] not configured or no recipients, skipping send: ${email.subject}`);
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
