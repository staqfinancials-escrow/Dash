import { parseNumber } from "./scorecard";
import { computeStatus, type Status } from "./status";

export interface CriteriaBreach {
  criterion: string;
  rule: string;
  shareBreachingPct: number;
  limitPct: number;
  count: number;
  asOf: string;
  status: Status;
}

export interface RowError {
  row: number;
  field: string;
  value: string;
  reason: string;
}

/** Default tolerance for acceptance-criteria breaches: lending-pack-wide, not per-criterion. */
const DEFAULT_TOLERANCE_PCT = 10;

export function parseCriteriaRows(
  rows: Record<string, string>[]
): { criteria: CriteriaBreach[]; errors: RowError[] } {
  const criteria: CriteriaBreach[] = [];
  const errors: RowError[] = [];

  rows.forEach((row, i) => {
    const rowNum = i + 2;
    const rowErrors: RowError[] = [];
    const fail = (field: string, value: string, reason: string) =>
      rowErrors.push({ row: rowNum, field, value, reason });

    if (!row.criterion?.trim()) fail("criterion", row.criterion ?? "", "missing");

    const shareBreachingPct = parseNumber(row.share_breaching_pct);
    if (shareBreachingPct === null) fail("share_breaching_pct", row.share_breaching_pct ?? "", "not a number");

    const limitPct = parseNumber(row.limit_pct);
    if (limitPct === null) fail("limit_pct", row.limit_pct ?? "", "not a number");

    const count = parseNumber(row.count);
    if (count === null) fail("count", row.count ?? "", "not a number");

    if (rowErrors.length > 0) {
      errors.push(...rowErrors);
      return;
    }

    const status = computeStatus({
      area: "risk_acceptance",
      metric: row.criterion,
      unit: "%",
      current: shareBreachingPct as number,
      previous: shareBreachingPct as number,
      target: limitPct as number,
      direction: "lower_is_better",
      tolerancePct: DEFAULT_TOLERANCE_PCT,
      owner: "",
      asOf: row.as_of ?? "",
    }).status;

    criteria.push({
      criterion: row.criterion,
      rule: row.rule,
      shareBreachingPct: shareBreachingPct as number,
      limitPct: limitPct as number,
      count: count as number,
      asOf: row.as_of ?? "",
      status,
    });
  });

  return { criteria, errors };
}
