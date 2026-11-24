import { describe, expect, it } from "vitest";
import { areaOrder } from "./lookup";
import { loadPack } from "./load";

describe("loadPack", () => {
  it("loads the lending pack from packs/lending.yaml", () => {
    const pack = loadPack("lending");
    expect(pack.id).toBe("lending");
    expect(areaOrder(pack)).toContain("portfolio_strength");
  });

  it("caches the parsed pack across calls", () => {
    expect(loadPack("lending")).toBe(loadPack("lending"));
  });
});
