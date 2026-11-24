import { parseNumber } from "./scorecard";

export interface RowError {
  row: number;
  field: string;
  value: string;
  reason: string;
}

export interface FeedSeries {
  months: string[];
  /** One array per expected column, same length and order as `months`; a bad or missing cell is `null`, not a guess. */
  series: Record<string, (number | null)[]>;
}

const MONTH_RE = /^\d{4}-\d{2}$/;

function monthIndex(month: string): number {
  const [y, m] = month.split("-").map(Number);
  return y * 12 + (m - 1);
}

/**
 * Validates a feed tab (one row per month) against the columns a pack expects
 * for that area. Per principle 4, a bad cell is reported and left as a gap
 * (`null`) in the series rather than drawn as zero or dropped silently; a
 * missing column or a gap in the month sequence is reported once.
 */
export function parseFeedRows(
  expectedColumns: readonly string[],
  rows: Record<string, string>[]
): { series: FeedSeries; errors: RowError[] } {
  const errors: RowError[] = [];
  const months: string[] = [];
  const series: Record<string, (number | null)[]> = Object.fromEntries(
    expectedColumns.map((c) => [c, []])
  );

  if (rows.length > 0) {
    const headerKeys = new Set(Object.keys(rows[0]));
    for (const column of expectedColumns) {
      if (!headerKeys.has(column)) {
        errors.push({ row: 1, field: column, value: "", reason: "column missing from sheet" });
      }
    }
  }

  let previousMonth: string | null = null;
  rows.forEach((row, i) => {
    const rowNum = i + 2; // +1 for 1-indexing, +1 for the header row
    const month = row.month;

    if (!month || !MONTH_RE.test(month)) {
      errors.push({ row: rowNum, field: "month", value: month ?? "", reason: "not a YYYY-MM month" });
    } else {
      if (previousMonth !== null && monthIndex(month) !== monthIndex(previousMonth) + 1) {
        errors.push({
          row: rowNum,
          field: "month",
          value: month,
          reason: `not consecutive with previous month ${previousMonth}`,
        });
      }
      previousMonth = month;
    }
    months.push(month ?? `row ${rowNum}`);

    for (const column of expectedColumns) {
      const raw = column in row ? row[column] : undefined;
      const value = raw === undefined ? null : parseNumber(raw);
      if (raw !== undefined && raw.trim() !== "" && value === null) {
        errors.push({ row: rowNum, field: column, value: raw, reason: "not a number" });
      }
      series[column].push(value);
    }
  });

  return { series: { months, series }, errors };
}
