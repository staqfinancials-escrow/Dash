import type { Direction, Metric } from "./status";

/** One row of the scorecard tab, section 5 of PRODUCT_BRIEF.md, before validation. */
export interface ScorecardRow {
  area: string;
  metric: string;
  unit: string;
  current: string;
  previous: string;
  target: string;
  direction: string;
  tolerance_pct: string;
  owner: string;
  as_of: string;
  [key: string]: string;
}

export interface RowError {
  row: number;
  field: string;
  value: string;
  reason: string;
}

const DIRECTIONS: Direction[] = ["higher_is_better", "lower_is_better"];

function isDirection(value: string): value is Direction {
  return (DIRECTIONS as string[]).includes(value);
}

export function parseNumber(value: string): number | null {
  if (value === undefined || value.trim() === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/**
 * Validates and converts raw scorecard rows into typed Metric objects.
 * Per principle 4 (trust before beauty), a row with a bad or missing field is
 * reported as an error and left out of the metrics rather than drawn with a
 * guessed or zeroed value.
 */
export function parseScorecardRows(rows: Record<string, string>[]): {
  metrics: Metric[];
  errors: RowError[];
} {
  const metrics: Metric[] = [];
  const errors: RowError[] = [];

  rows.forEach((row, i) => {
    const rowNum = i + 2; // +1 for 1-indexing, +1 for the header row
    const rowErrors: RowError[] = [];
    const fail = (field: string, value: string, reason: string) =>
      rowErrors.push({ row: rowNum, field, value, reason });

    if (!row.area?.trim()) fail("area", row.area ?? "", "missing");
    if (!row.metric?.trim()) fail("metric", row.metric ?? "", "missing");

    const current = parseNumber(row.current);
    if (current === null) fail("current", row.current ?? "", "not a number");

    const previous = parseNumber(row.previous);
    if (previous === null) fail("previous", row.previous ?? "", "not a number");

    const target = parseNumber(row.target);
    if (target === null) fail("target", row.target ?? "", "not a number");

    const tolerancePct = parseNumber(row.tolerance_pct);
    if (tolerancePct === null) fail("tolerance_pct", row.tolerance_pct ?? "", "not a number");

    if (!isDirection(row.direction)) {
      fail("direction", row.direction ?? "", `must be one of: ${DIRECTIONS.join(", ")}`);
    }

    if (rowErrors.length > 0) {
      errors.push(...rowErrors);
      return;
    }

    metrics.push({
      area: row.area,
      metric: row.metric,
      unit: row.unit,
      current: current as number,
      previous: previous as number,
      target: target as number,
      direction: row.direction as Direction,
      tolerancePct: tolerancePct as number,
      owner: row.owner,
      asOf: row.as_of,
    });
  });

  return { metrics, errors };
}
