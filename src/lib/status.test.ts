import { describe, expect, it } from "vitest";
import { buildAttentionList, computeStatus, type Metric } from "./status";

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

describe("computeStatus", () => {
  it("is on_track when current equals target (higher_is_better)", () => {
    const result = computeStatus(
      metric({ direction: "higher_is_better", current: 450, previous: 440, target: 450 })
    );
    expect(result.status).toBe("ok");
    expect(result.gapPct).toBe(0);
  });

  it("is on_track when current equals target (lower_is_better)", () => {
    const result = computeStatus(metric({ current: 7.0, previous: 6.9, target: 7.0 }));
    expect(result.status).toBe("ok");
    expect(result.gapPct).toBe(0);
  });

  it("is on_watch exactly at the tolerance boundary (lower_is_better)", () => {
    // target 100, tolerance 10% -> watch boundary is 110
    const result = computeStatus(
      metric({ current: 110, previous: 108, target: 100, tolerancePct: 10 })
    );
    expect(result.status).toBe("warn");
  });

  it("is on_watch exactly at the tolerance boundary (higher_is_better)", () => {
    // target 100, tolerance 10% -> watch boundary is 90
    const result = computeStatus(
      metric({ direction: "higher_is_better", current: 90, previous: 92, target: 100, tolerancePct: 10 })
    );
    expect(result.status).toBe("warn");
  });

  it("is critical just past the tolerance boundary", () => {
    const result = computeStatus(
      metric({ current: 110.01, previous: 108, target: 100, tolerancePct: 10 })
    );
    expect(result.status).toBe("critical");
  });

  it("treats zero change as not improving, in either direction", () => {
    const lower = computeStatus(metric({ current: 8, previous: 8, direction: "lower_is_better" }));
    const higher = computeStatus(metric({ current: 8, previous: 8, direction: "higher_is_better", target: 10 }));
    expect(lower.change).toBe(0);
    expect(lower.improving).toBe(false);
    expect(higher.change).toBe(0);
    expect(higher.improving).toBe(false);
  });

  it("handles a target of zero that is met", () => {
    const result = computeStatus(
      metric({ current: 0, previous: 0.5, target: 0, direction: "lower_is_better" })
    );
    expect(result.status).toBe("ok");
    expect(result.gapPct).toBe(0);
  });

  it("handles a target of zero that is missed, without dividing by zero", () => {
    const result = computeStatus(
      metric({ current: 5, previous: 4, target: 0, direction: "lower_is_better", tolerancePct: 10 })
    );
    expect(result.status).toBe("critical");
    expect(result.gapPct).toBe(Infinity);
    expect(Number.isNaN(result.gapPct)).toBe(false);
  });
});

describe("buildAttentionList", () => {
  it("excludes on_track metrics, sorts critical before warn, then by gap_pct descending", () => {
    const metrics: Metric[] = [
      metric({ metric: "ok_metric", current: 5, previous: 5, target: 7 }), // ok
      metric({ metric: "warn_small_gap", current: 7.2, previous: 7.1, target: 7.0, tolerancePct: 10 }), // warn
      metric({ metric: "critical_big_gap", current: 20, previous: 18, target: 7.0, tolerancePct: 10 }), // critical
      metric({ metric: "critical_small_gap", current: 8.0, previous: 7.8, target: 7.0, tolerancePct: 10 }), // critical
    ];

    const attention = buildAttentionList(metrics);

    expect(attention.map((m) => m.metric)).toEqual([
      "critical_big_gap",
      "critical_small_gap",
      "warn_small_gap",
    ]);
  });
});
