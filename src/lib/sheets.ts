/**
 * Reads one tab of a Google Sheet with a caller-supplied OAuth access token
 * (see google-oauth.ts). M1 used a single service-account credential; M4
 * replaced it with each organization's own Google sign-in, so this no
 * longer needs the `googleapis` SDK — a plain fetch against the Sheets API
 * is all a single read needs.
 *
 * Columns are mapped by the sheet's own header row, not by position, so a
 * customer can reorder columns without breaking the read.
 */
export async function fetchSheetTabRows(
  sheetId: string,
  accessToken: string,
  tabName: string
): Promise<Record<string, string>[]> {
  const range = encodeURIComponent(`${tabName}!A:Z`);
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/${range}`;
  const response = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });

  if (!response.ok) {
    throw new Error(`Google Sheets read failed (${response.status}) for tab "${tabName}": ${await response.text()}`);
  }

  const data = (await response.json()) as { values?: string[][] };
  const [header, ...dataRows] = data.values ?? [];
  if (!header) return [];

  return dataRows.map((row) => Object.fromEntries(header.map((column, i) => [column, row[i] ?? ""])));
}
