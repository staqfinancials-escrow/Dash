import { NextResponse } from "next/server";
import { getDashboardData } from "@/lib/data";
import { buildDigestEmail } from "@/lib/alerts";
import { sendEmail } from "@/lib/email";
import { isAccountsConfigured } from "@/lib/supabase/admin";
import { listOrgsWithSheetConnected } from "@/lib/sheet-connections";

/**
 * Triggered by the Vercel Cron schedule in vercel.json. Vercel injects
 * `Authorization: Bearer $CRON_SECRET` on its own invocations when that env
 * var is set; anything else (a stray request, a misconfigured deploy) is
 * rejected rather than silently sending mail.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;

  if (secret) {
    if (request.headers.get("authorization") !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  } else if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "CRON_SECRET is not configured" }, { status: 500 });
  }

  if (!isAccountsConfigured()) {
    // Single-tenant fallback, same as before accounts existed: one digest,
    // sent to ALERT_RECIPIENTS (or just logged, if that's unset too).
    const data = await getDashboardData(null);
    const email = buildDigestEmail(data);
    const result = await sendEmail(email);
    return NextResponse.json([{ ...result, subject: email.subject, dataErrors: data.errors.length }]);
  }

  const orgs = await listOrgsWithSheetConnected();
  const results = await Promise.all(
    orgs.map(async ({ orgId, connectedEmail }) => {
      const data = await getDashboardData(orgId);
      const email = buildDigestEmail(data);
      const result = await sendEmail({ ...email, to: [connectedEmail] });
      return { orgId, ...result, subject: email.subject, dataErrors: data.errors.length };
    })
  );

  return NextResponse.json(results);
}
