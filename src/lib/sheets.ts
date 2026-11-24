import { google } from "googleapis";
import type { ScorecardRow } from "./scorecard";

/**
 * M1 reads a single customer's sheet via a Google service account that the
 * founder shares their sheet with (read-only). Per-user Google OAuth
 * (spreadsheets.readonly, sign-in, multi-tenant) is M4's job.
 */
const SCORECARD_RANGE = "scorecard!A:J";

const SCORECARD_COLUMNS = [
  "area",
  "metric",
  "unit",
  "current",
  "previous",
  "target",
  "direction",
  "tolerance_pct",
  "owner",
  "as_of",
] as const;

export function isGoogleSheetConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL &&
      process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY &&
      process.env.GOOGLE_SHEET_ID
  );
}

export async function fetchScorecardFromGoogleSheet(): Promise<ScorecardRow[]> {
  const auth = new google.auth.JWT({
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    // Env vars can't hold real newlines, so the key is stored with literal "\n".
    key: process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
  });

  const sheets = google.sheets({ version: "v4", auth });
  const { data } = await sheets.spreadsheets.values.get({
    spreadsheetId: process.env.GOOGLE_SHEET_ID,
    range: SCORECARD_RANGE,
  });

  const [, ...dataRows] = data.values ?? [];
  return dataRows.map(
    (row) =>
      Object.fromEntries(
        SCORECARD_COLUMNS.map((column, i) => [column, row[i] ?? ""])
      ) as unknown as ScorecardRow
  );
}
