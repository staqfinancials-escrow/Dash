import { describe, expect, it } from "vitest";
import { parseCriteriaRows } from "./criteria";

function row(overrides: Partial<Record<string, string>>): Record<string, string> {
  return {
    criterion: "Debt-to-income",
    rule: "DTI <= 45%",
    share_breaching_pct: "6.2",
    limit_pct: "5.0",
    count: "38",
    as_of: "2026-10",
    ...overrides,
  };
}

describe("parseCriteriaRows", () => {
  it("accepts a well-formed row and derives a status", () => {
    const { criteria, errors } = parseCriteriaRows([row({})]);
    expect(errors).toEqual([]);
    expect(criteria[0]).toMatchObject({ criterion: "Debt-to-income", status: "critical" });
  });

  it("marks a breach within tolerance as on watch", () => {
    // limit 5.0, 10% tolerance -> watch boundary 5.5
    const { criteria } = parseCriteriaRows([row({ share_breaching_pct: "5.3" })]);
    expect(criteria[0].status).toBe("warn");
  });

  it("marks a breach at or under the limit as on track", () => {
    const { criteria } = parseCriteriaRows([row({ share_breaching_pct: "4.0" })]);
    expect(criteria[0].status).toBe("ok");
  });

  it("flags a non-numeric cell instead of coercing it", () => {
    const { criteria, errors } = parseCriteriaRows([row({ count: "n/a" })]);
    expect(criteria).toHaveLength(0);
    expect(errors).toEqual([{ row: 2, field: "count", value: "n/a", reason: "not a number" }]);
  });
});
