import { AREA_FEED_TABS } from "./packs/lending";
import { parseScorecardRows } from "./scorecard";
import { parseFeedRows, type FeedSeries } from "./feed";
import { parseCriteriaRows, type CriteriaBreach } from "./criteria";
import { parseBucketRows, type LoanBucket } from "./buckets";
import type { Metric } from "./status";
import { fetchSheetTabRows } from "./sheets";
import { readSampleTab } from "./sample-data";
import { getSheetConnection } from "./sheet-connections";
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

export interface DashboardData {
  metrics: Metric[];
  feeds: Record<string, FeedSeries>;
  criteria: CriteriaBreach[];
  buckets: LoanBucket[];
  errors: DataError[];
  source: ScorecardSource;
}

/**
 * `orgId` is null in two cases: accounts aren't configured at all (local dev
 * without Supabase set up), or this org hasn't connected a Google Sheet yet.
 * Either way this falls back to sample-data/, clearly labelled, same as
 * before accounts existed.
 */
export async function getDashboardData(orgId: string | null): Promise<DashboardData> {
  const connection = orgId ? await getSheetConnection(orgId) : null;
  const useGoogleSheet = Boolean(connection?.googleSheetId);

  const accessToken = useGoogleSheet
    ? await getAccessTokenFromRefreshToken(decryptSecret(connection!.encryptedRefreshToken))
    : null;

  const readTab = (tabName: string): Promise<Record<string, string>[]> =>
    useGoogleSheet
      ? fetchSheetTabRows(connection!.googleSheetId as string, accessToken as string, tabName)
      : Promise.resolve(readSampleTab(tabName));

  const errors: DataError[] = [];
  const tag = (tab: string, rows: { row: number; field: string; value: string; reason: string }[]) =>
    rows.forEach((e) => errors.push({ tab, ...e }));

  const scorecardRows = await readTab("scorecard");
  const { metrics, errors: scorecardErrors } = parseScorecardRows(scorecardRows);
  tag("scorecard", scorecardErrors);

  const feeds: Record<string, FeedSeries> = {};
  for (const [areaId, { feedTab, metrics: metricIds }] of Object.entries(AREA_FEED_TABS)) {
    const rows = await readTab(feedTab);
    const { series, errors: feedErrors } = parseFeedRows(metricIds, rows);
    feeds[areaId] = series;
    tag(feedTab, feedErrors);
  }

  const criteriaRows = await readTab("criteria");
  const { criteria, errors: criteriaErrors } = parseCriteriaRows(criteriaRows);
  tag("criteria", criteriaErrors);

  const bucketRows = await readTab("buckets");
  const { buckets, errors: bucketErrors } = parseBucketRows(bucketRows);
  tag("buckets", bucketErrors);

  return {
    metrics,
    feeds,
    criteria,
    buckets,
    errors,
    source: useGoogleSheet ? "google_sheet" : "sample_data",
  };
}
