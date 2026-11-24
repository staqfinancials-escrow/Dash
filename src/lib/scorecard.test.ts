import { describe, expect, it } from "vitest";
import { parseScorecardRows, type ScorecardRow } from "./scorecard";

function row(overrides: Partial<ScorecardRow>): ScorecardRow {
  return {
    area: "portfolio_strength",
    metric: "par30",
    unit: "%",
    current: "8.9",
    previous: "8.5",
    target: "7.0",
    direction: "lower_is_better",
    tolerance_pct: "10",
    owner: "Head of Collections",
    as_of: "2026-10",
    ...overrides,
  };
}

describe("parseScorecardRows", () => {
  it("accepts a well-formed row", () => {
    const { metrics, errors } = parseScorecardRows([row({})]);
    expect(errors).toEqual([]);
    expect(metrics).toHaveLength(1);
    expect(metrics[0]).toMatchObject({ metric: "par30", current: 8.9, target: 7.0, tolerancePct: 10 });
  });

  it("flags text in a number cell instead of coercing it", () => {
    const { metrics, errors } = parseScorecardRows([row({ current: "n/a" })]);
    expect(metrics).toHaveLength(0);
    expect(errors).toEqual([{ row: 2, field: "current", value: "n/a", reason: "not a number" }]);
  });

  it("flags a missing required field", () => {
    const { metrics, errors } = parseScorecardRows([row({ area: "" })]);
    expect(metrics).toHaveLength(0);
    expect(errors[0]).toMatchObject({ field: "area", reason: "missing" });
  });

  it("flags an unrecognised direction value", () => {
    const { metrics, errors } = parseScorecardRows([row({ direction: "sideways" })]);
    expect(metrics).toHaveLength(0);
    expect(errors[0]).toMatchObject({ field: "direction", value: "sideways" });
  });

  it("reports row numbers that account for the header row", () => {
    const { errors } = parseScorecardRows([row({}), row({ target: "oops" })]);
    expect(errors).toEqual([{ row: 3, field: "target", value: "oops", reason: "not a number" }]);
  });

  it("keeps valid rows when other rows in the same batch fail", () => {
    const { metrics, errors } = parseScorecardRows([row({ metric: "npl_ratio", current: "bad" }), row({})]);
    expect(errors).toHaveLength(1);
    expect(metrics).toHaveLength(1);
    expect(metrics[0].metric).toBe("par30");
  });
});
