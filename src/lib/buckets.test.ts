import { describe, expect, it } from "vitest";
import { parseBucketRows } from "./buckets";

function row(overrides: Partial<Record<string, string>>): Record<string, string> {
  return { bucket: "Current (0-29 days)", share_pct: "91.1", amount_m: "583.0", count: "41643", as_of: "2026-10", ...overrides };
}

describe("parseBucketRows", () => {
  it("accepts a well-formed row", () => {
    const { buckets, errors } = parseBucketRows([row({})]);
    expect(errors).toEqual([]);
    expect(buckets[0]).toMatchObject({ bucket: "Current (0-29 days)", sharePct: 91.1 });
  });

  it("flags a non-numeric cell instead of coercing it", () => {
    const { buckets, errors } = parseBucketRows([row({ amount_m: "n/a" })]);
    expect(buckets).toHaveLength(0);
    expect(errors).toEqual([{ row: 2, field: "amount_m", value: "n/a", reason: "not a number" }]);
  });

  it("flags a missing bucket name", () => {
    const { errors } = parseBucketRows([row({ bucket: "" })]);
    expect(errors).toEqual([{ row: 2, field: "bucket", value: "", reason: "missing" }]);
  });
});
