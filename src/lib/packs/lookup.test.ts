import { describe, expect, it } from "vitest";
import { areaLabel, metricLabel } from "./lookup";
import { loadPack } from "./load";

describe("areaLabel / metricLabel", () => {
  it("resolves area and metric labels by id", () => {
    const pack = loadPack("lending");
    expect(areaLabel(pack, "portfolio_strength")).toBe("Portfolio strength");
    expect(metricLabel(pack, "par30")).toBe("PAR30");
  });

  it("falls back to the raw id when a label is unknown", () => {
    const pack = loadPack("lending");
    expect(areaLabel(pack, "nonexistent")).toBe("nonexistent");
    expect(metricLabel(pack, "nonexistent")).toBe("nonexistent");
  });
});
