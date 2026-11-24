import { describe, expect, it } from "vitest";
import { parseFeedRows } from "./feed";

const COLUMNS = ["par30", "npl_ratio"] as const;

function row(overrides: Partial<Record<string, string>>): Record<string, string> {
  return { month: "2026-01", par30: "7.1", npl_ratio: "3.5", ...overrides };
}

describe("parseFeedRows", () => {
  it("builds parallel month/series arrays from well-formed rows", () => {
    const { series, errors } = parseFeedRows(COLUMNS, [
      row({ month: "2026-01" }),
      row({ month: "2026-02", par30: "7.3" }),
    ]);
    expect(errors).toEqual([]);
    expect(series.months).toEqual(["2026-01", "2026-02"]);
    expect(series.series.par30).toEqual([7.1, 7.3]);
    expect(series.series.npl_ratio).toEqual([3.5, 3.5]);
  });

  it("flags a non-numeric cell and leaves a gap instead of a guess", () => {
    const { series, errors } = parseFeedRows(COLUMNS, [row({ par30: "n/a" })]);
    expect(series.series.par30).toEqual([null]);
    expect(errors).toEqual([{ row: 2, field: "par30", value: "n/a", reason: "not a number" }]);
  });

  it("flags a month that isn't YYYY-MM", () => {
    const { errors } = parseFeedRows(COLUMNS, [row({ month: "Jan 2026" })]);
    expect(errors).toEqual([{ row: 2, field: "month", value: "Jan 2026", reason: "not a YYYY-MM month" }]);
  });

  it("flags a gap in the month sequence", () => {
    const { errors } = parseFeedRows(COLUMNS, [row({ month: "2026-01" }), row({ month: "2026-03" })]);
    expect(errors).toEqual([
      { row: 3, field: "month", value: "2026-03", reason: "not consecutive with previous month 2026-01" },
    ]);
  });

  it("flags a column missing from the sheet entirely", () => {
    const { errors } = parseFeedRows(COLUMNS, [{ month: "2026-01", par30: "7.1" }]);
    expect(errors).toContainEqual({
      row: 1,
      field: "npl_ratio",
      value: "",
      reason: "column missing from sheet",
    });
  });
});
