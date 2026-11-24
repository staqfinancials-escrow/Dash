import { NextResponse } from "next/server";
import { getDashboardData } from "@/lib/data";
import { buildDigestEmail } from "@/lib/alerts";
import { sendEmail } from "@/lib/email";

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

  const data = await getDashboardData();
  const email = buildDigestEmail(data);
  const result = await sendEmail(email);

  return NextResponse.json({ ...result, subject: email.subject, dataErrors: data.errors.length });
}
