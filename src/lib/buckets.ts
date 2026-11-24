import { parseNumber } from "./scorecard";

export interface LoanBucket {
  bucket: string;
  sharePct: number;
  amountM: number;
  count: number;
  asOf: string;
}

export interface RowError {
  row: number;
  field: string;
  value: string;
  reason: string;
}

export function parseBucketRows(
  rows: Record<string, string>[]
): { buckets: LoanBucket[]; errors: RowError[] } {
  const buckets: LoanBucket[] = [];
  const errors: RowError[] = [];

  rows.forEach((row, i) => {
    const rowNum = i + 2;
    const rowErrors: RowError[] = [];
    const fail = (field: string, value: string, reason: string) =>
      rowErrors.push({ row: rowNum, field, value, reason });

    if (!row.bucket?.trim()) fail("bucket", row.bucket ?? "", "missing");

    const sharePct = parseNumber(row.share_pct);
    if (sharePct === null) fail("share_pct", row.share_pct ?? "", "not a number");

    const amountM = parseNumber(row.amount_m);
    if (amountM === null) fail("amount_m", row.amount_m ?? "", "not a number");

    const count = parseNumber(row.count);
    if (count === null) fail("count", row.count ?? "", "not a number");

    if (rowErrors.length > 0) {
      errors.push(...rowErrors);
      return;
    }

    buckets.push({
      bucket: row.bucket,
      sharePct: sharePct as number,
      amountM: amountM as number,
      count: count as number,
      asOf: row.as_of ?? "",
    });
  });

  return { buckets, errors };
}
