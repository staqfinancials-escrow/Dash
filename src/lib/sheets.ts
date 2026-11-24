import { google } from "googleapis";

/**
 * M1 reads a single customer's sheet via a Google service account that the
 * founder shares their sheet with (read-only). Per-user Google OAuth
 * (spreadsheets.readonly, sign-in, multi-tenant) is M4's job.
 *
 * Columns are mapped by the sheet's own header row, not by position, so a
 * customer can reorder columns without breaking the read.
 */

export function isGoogleSheetConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL &&
      process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY &&
      process.env.GOOGLE_SHEET_ID
  );
}

function sheetsClient() {
  const auth = new google.auth.JWT({
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    // Env vars can't hold real newlines, so the key is stored with literal "\n".
    key: process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
  });
  return google.sheets({ version: "v4", auth });
}

export async function fetchSheetTabRows(tabName: string): Promise<Record<string, string>[]> {
  const sheets = sheetsClient();
  const { data } = await sheets.spreadsheets.values.get({
    spreadsheetId: process.env.GOOGLE_SHEET_ID,
    range: `${tabName}!A:Z`,
  });

  const [header, ...dataRows] = data.values ?? [];
  if (!header) return [];

  return dataRows.map((row) =>
    Object.fromEntries(header.map((column: string, i: number) => [column, row[i] ?? ""]))
  );
}
