import { parseNumber } from "./scorecard";
import { computeStatus, type Status } from "./status";
import type { PackExtraTable } from "./packs/types";

/**
 * Generic readers for a pack's "extra tables" (section 7's acceptance
 * criteria breaches and loan-by-days-overdue tables are the first two
 * examples). Column names and the status rule all come from the pack's own
 * config — this file doesn't know what "par30" or "criterion" mean, which
 * is the M5 proof: a different pack's extra tables need no changes here.
 */

export interface RowError {
  row: number;
  field: string;
  value: string;
  reason: string;
}

export interface RankedBarRow {
  label: string;
  valuePct: number;
}

export interface StatusTableRow {
  name: string;
  rule: string;
  value: number;
  limit: number;
  count: number | null;
  status: Status;
}

type RankedBarsTable = Extract<PackExtraTable, { type: "ranked_bars" }>;
type StatusTableConfig = Extract<PackExtraTable, { type: "status_table" }>;

export function parseRankedBarRows(
  table: RankedBarsTable,
  rows: Record<string, string>[]
): { rows: RankedBarRow[]; errors: RowError[] } {
  const result: RankedBarRow[] = [];
  const errors: RowError[] = [];

  rows.forEach((row, i) => {
    const rowNum = i + 2;
    const label = row[table.labelColumn];
    const rawValue = row[table.valuePctColumn];
    const valuePct = parseNumber(rawValue ?? "");

    if (!label?.trim()) {
      errors.push({ row: rowNum, field: table.labelColumn, value: label ?? "", reason: "missing" });
    }
    if (valuePct === null) {
      errors.push({ row: rowNum, field: table.valuePctColumn, value: rawValue ?? "", reason: "not a number" });
    }
    if (label?.trim() && valuePct !== null) {
      result.push({ label, valuePct });
    }
  });

  return { rows: result, errors };
}

export function parseStatusTableRows(
  table: StatusTableConfig,
  rows: Record<string, string>[]
): { rows: StatusTableRow[]; errors: RowError[] } {
  const result: StatusTableRow[] = [];
  const errors: RowError[] = [];

  rows.forEach((row, i) => {
    const rowNum = i + 2;
    const rowErrors: RowError[] = [];
    const fail = (field: string, value: string, reason: string) =>
      rowErrors.push({ row: rowNum, field, value, reason });

    const name = row[table.nameColumn];
    if (!name?.trim()) fail(table.nameColumn, name ?? "", "missing");

    const value = parseNumber(row[table.valueColumn] ?? "");
    if (value === null) fail(table.valueColumn, row[table.valueColumn] ?? "", "not a number");

    const limit = parseNumber(row[table.limitColumn] ?? "");
    if (limit === null) fail(table.limitColumn, row[table.limitColumn] ?? "", "not a number");

    let count: number | null = null;
    if (table.countColumn) {
      count = parseNumber(row[table.countColumn] ?? "");
      if (count === null) fail(table.countColumn, row[table.countColumn] ?? "", "not a number");
    }

    if (rowErrors.length > 0) {
      errors.push(...rowErrors);
      return;
    }

    const status = computeStatus({
      area: "",
      metric: name,
      unit: "%",
      current: value as number,
      previous: value as number,
      target: limit as number,
      direction: table.direction,
      tolerancePct: table.tolerancePct,
      owner: "",
      asOf: "",
    }).status;

    result.push({
      name,
      rule: table.ruleColumn ? (row[table.ruleColumn] ?? "") : "",
      value: value as number,
      limit: limit as number,
      count,
      status,
    });
  });

  return { rows: result, errors };
}
