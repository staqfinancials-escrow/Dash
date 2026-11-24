import { loadPack } from "./packs/load";
import type { Pack, PackExtraTable } from "./packs/types";
import { parseScorecardRows } from "./scorecard";
import { parseFeedRows, type FeedSeries } from "./feed";
import { parseRankedBarRows, parseStatusTableRows, type RankedBarRow, type StatusTableRow } from "./extra-tables";
import type { Metric } from "./status";
import { fetchSheetTabRows } from "./sheets";
import { readSampleTab } from "./sample-data";
import { getSheetConnection } from "./sheet-connections";
import { getOrgPackId } from "./org";
import { decryptSecret } from "./crypto";
import { getAccessTokenFromRefreshToken } from "./google-oauth";

export type ScorecardSource = "google_sheet" | "sample_data";

export interface DataError {
  tab: string;
  row: number;
  field: string;
  value: string;
  reason: string;
}

export type ExtraTableResult =
  | { type: "ranked_bars"; areaId: string; table: Extract<PackExtraTable, { type: "ranked_bars" }>; rows: RankedBarRow[] }
  | { type: "status_table"; areaId: string; table: Extract<PackExtraTable, { type: "status_table" }>; rows: StatusTableRow[] };

export interface DashboardData {
  pack: Pack;
  metrics: Metric[];
  feeds: Record<string, FeedSeries>;
  extraTables: ExtraTableResult[];
  errors: DataError[];
  source: ScorecardSource;
}

/**
 * `orgId` is null in two cases: accounts aren't configured at all (local dev
 * without Supabase set up — the active pack then comes from the ACTIVE_PACK
 * env var, defaulting to "lending"), or this org hasn't connected a Google
 * Sheet yet. Either way sheet reads fall back to sample-data/<pack>/,
 * clearly labelled, same as before accounts existed.
 */
export async function getDashboardData(orgId: string | null): Promise<DashboardData> {
  const packId = orgId ? await getOrgPackId(orgId) : (process.env.ACTIVE_PACK ?? "lending");
  const pack = loadPack(packId);

  const connection = orgId ? await getSheetConnection(orgId) : null;
  const useGoogleSheet = Boolean(connection?.googleSheetId);

  const accessToken = useGoogleSheet
    ? await getAccessTokenFromRefreshToken(decryptSecret(connection!.encryptedRefreshToken))
    : null;

  const readTab = (tabName: string): Promise<Record<string, string>[]> =>
    useGoogleSheet
      ? fetchSheetTabRows(connection!.googleSheetId as string, accessToken as string, tabName)
      : Promise.resolve(readSampleTab(packId, tabName));

  const errors: DataError[] = [];
  const tag = (tab: string, rows: { row: number; field: string; value: string; reason: string }[]) =>
    rows.forEach((e) => errors.push({ tab, ...e }));

  const scorecardRows = await readTab("scorecard");
  const { metrics, errors: scorecardErrors } = parseScorecardRows(scorecardRows);
  tag("scorecard", scorecardErrors);

  const feeds: Record<string, FeedSeries> = {};
  const extraTables: ExtraTableResult[] = [];

  for (const area of pack.areas) {
    const metricIds = area.metrics.map((m) => m.id);
    const feedRows = await readTab(area.feedTab);
    const { series, errors: feedErrors } = parseFeedRows(metricIds, feedRows);
    feeds[area.id] = series;
    tag(area.feedTab, feedErrors);

    for (const table of area.extraTables) {
      const rows = await readTab(table.tab);
      if (table.type === "ranked_bars") {
        const { rows: parsed, errors: tableErrors } = parseRankedBarRows(table, rows);
        extraTables.push({ type: "ranked_bars", areaId: area.id, table, rows: parsed });
        tag(table.tab, tableErrors);
      } else {
        const { rows: parsed, errors: tableErrors } = parseStatusTableRows(table, rows);
        extraTables.push({ type: "status_table", areaId: area.id, table, rows: parsed });
        tag(table.tab, tableErrors);
      }
    }
  }

  return {
    pack,
    metrics,
    feeds,
    extraTables,
    errors,
    source: useGoogleSheet ? "google_sheet" : "sample_data",
  };
}
