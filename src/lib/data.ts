import { parseScorecardRows, type RowError } from "./scorecard";
import type { Metric } from "./status";
import { fetchScorecardFromGoogleSheet, isGoogleSheetConfigured } from "./sheets";
import { readSampleScorecard } from "./sample-data";

export type ScorecardSource = "google_sheet" | "sample_data";

export interface ScorecardData {
  metrics: Metric[];
  errors: RowError[];
  source: ScorecardSource;
}

export async function getScorecard(): Promise<ScorecardData> {
  if (isGoogleSheetConfigured()) {
    const rows = await fetchScorecardFromGoogleSheet();
    const { metrics, errors } = parseScorecardRows(rows);
    return { metrics, errors, source: "google_sheet" };
  }

  const rows = readSampleScorecard();
  const { metrics, errors } = parseScorecardRows(rows);
  return { metrics, errors, source: "sample_data" };
}
