import { describe, expect, it } from "vitest";
import { buildDigestEmail, detectNewlyCritical } from "./alerts";
import type { Metric } from "./status";
import type { DashboardData } from "./data";
import { loadPack } from "./packs/load";

function metric(overrides: Partial<Metric>): Metric {
  return {
    area: "portfolio_strength",
    metric: "par30",
    unit: "%",
    current: 7.0,
    previous: 7.0,
    target: 7.0,
    direction: "lower_is_better",
    tolerancePct: 10,
    owner: "Head of Collections",
    asOf: "2026-10",
    ...overrides,
  };
}

describe("detectNewlyCritical", () => {
  it("includes a metric that crossed from on_track into critical", () => {
    const result = detectNewlyCritical([metric({ current: 20, previous: 7, target: 7, tolerancePct: 10 })]);
    expect(result).toHaveLength(1);
    expect(result[0].metric).toBe("par30");
  });

  it("includes a metric that crossed from on_watch into critical", () => {
    // target 7, tolerance 10% -> watch boundary 7.7
    const result = detectNewlyCritical([metric({ current: 20, previous: 7.5, target: 7, tolerancePct: 10 })]);
    expect(result).toHaveLength(1);
  });

  it("excludes a metric that was already critical last period", () => {
    const result = detectNewlyCritical([metric({ current: 20, previous: 18, target: 7, tolerancePct: 10 })]);
    expect(result).toHaveLength(0);
  });

  it("excludes a metric that is on track now", () => {
    const result = detectNewlyCritical([metric({ current: 7, previous: 20, target: 7, tolerancePct: 10 })]);
    expect(result).toHaveLength(0);
  });
});

describe("buildDigestEmail", () => {
  function dashboard(metrics: Metric[]): DashboardData {
    return { pack: loadPack("lending"), metrics, feeds: {}, extraTables: [], errors: [], source: "sample_data" };
  }

  it("surfaces newly-critical metrics in their own section", () => {
    const email = buildDigestEmail(
      dashboard([metric({ metric: "par30", current: 20, previous: 7, target: 7, tolerancePct: 10 })])
    );
    expect(email.subject).toContain("1 critical");
    expect(email.text).toContain("New this week (just went critical)");
    expect(email.text).toContain("PAR30");
    expect(email.html).toContain("New this week");
  });

  it("says nothing needs attention when everything is on track", () => {
    const email = buildDigestEmail(dashboard([metric({ current: 6, previous: 6, target: 7 })]));
    expect(email.text).toContain("Nothing needs attention right now.");
    expect(email.text).not.toContain("New this week");
  });
});
