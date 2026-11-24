import { readFileSync } from "fs";
import path from "path";
import { parse } from "csv-parse/sync";
import type { ScorecardRow } from "./scorecard";

export function readSampleScorecard(): ScorecardRow[] {
  const csvPath = path.join(process.cwd(), "sample-data", "scorecard.csv");
  const content = readFileSync(csvPath, "utf-8");
  return parse(content, { columns: true, skip_empty_lines: true }) as ScorecardRow[];
}
