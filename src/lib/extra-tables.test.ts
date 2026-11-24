import { describe, expect, it } from "vitest";
import { parseRankedBarRows, parseStatusTableRows } from "./extra-tables";
import type { PackExtraTable } from "./packs/types";

const rankedBars: Extract<PackExtraTable, { type: "ranked_bars" }> = {
  id: "loan_buckets",
  type: "ranked_bars",
  title: "Loan book by days overdue",
  tab: "buckets",
  labelColumn: "bucket",
  valuePctColumn: "share_pct",
};

const statusTable: Extract<PackExtraTable, { type: "status_table" }> = {
  id: "criteria_breaches",
  type: "status_table",
  title: "Acceptance criteria breaches",
  tab: "criteria",
  nameColumn: "criterion",
  ruleColumn: "rule",
  valueColumn: "share_breaching_pct",
  limitColumn: "limit_pct",
  countColumn: "count",
  direction: "lower_is_better",
  tolerancePct: 10,
};

describe("parseRankedBarRows", () => {
  it("reads rows using the pack's own column names", () => {
    const { rows, errors } = parseRankedBarRows(rankedBars, [{ bucket: "Current (0-29 days)", share_pct: "91.1" }]);
    expect(errors).toEqual([]);
    expect(rows).toEqual([{ label: "Current (0-29 days)", valuePct: 91.1 }]);
  });

  it("flags a non-numeric value instead of coercing it", () => {
    const { rows, errors } = parseRankedBarRows(rankedBars, [{ bucket: "30-59 days", share_pct: "n/a" }]);
    expect(rows).toHaveLength(0);
    expect(errors).toEqual([{ row: 2, field: "share_pct", value: "n/a", reason: "not a number" }]);
  });

  it("works for a totally different pack's column names (genericity check)", () => {
    const returnsTable: Extract<PackExtraTable, { type: "ranked_bars" }> = {
      ...rankedBars,
      labelColumn: "reason",
      valuePctColumn: "share_of_returns_pct",
    };
    const { rows, errors } = parseRankedBarRows(returnsTable, [{ reason: "Wrong size", share_of_returns_pct: "34" }]);
    expect(errors).toEqual([]);
    expect(rows).toEqual([{ label: "Wrong size", valuePct: 34 }]);
  });
});

describe("parseStatusTableRows", () => {
  function row(overrides: Partial<Record<string, string>>): Record<string, string> {
    return {
      criterion: "Debt-to-income",
      rule: "DTI <= 45%",
      share_breaching_pct: "6.2",
      limit_pct: "5.0",
      count: "38",
      ...overrides,
    };
  }

  it("derives status from the table's own direction/tolerance", () => {
    const { rows, errors } = parseStatusTableRows(statusTable, [row({})]);
    expect(errors).toEqual([]);
    expect(rows[0]).toMatchObject({ name: "Debt-to-income", status: "critical" });
  });

  it("marks a breach within tolerance as on watch", () => {
    const { rows } = parseStatusTableRows(statusTable, [row({ share_breaching_pct: "5.3" })]);
    expect(rows[0].status).toBe("warn");
  });

  it("flags a non-numeric cell instead of coercing it", () => {
    const { rows, errors } = parseStatusTableRows(statusTable, [row({ count: "n/a" })]);
    expect(rows).toHaveLength(0);
    expect(errors).toEqual([{ row: 2, field: "count", value: "n/a", reason: "not a number" }]);
  });

  it("leaves rule empty when the table has no ruleColumn configured", () => {
    const noRule = { ...statusTable, ruleColumn: undefined };
    const { rows } = parseStatusTableRows(noRule, [row({})]);
    expect(rows[0].rule).toBe("");
  });
});
