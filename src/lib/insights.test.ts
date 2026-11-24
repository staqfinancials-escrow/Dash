import { describe, expect, it } from "vitest";
import { matchingInsights } from "./insights";
import type { Pack } from "./packs/types";
import type { MetricStatus } from "./status";

function pack(): Pack {
  return {
    id: "test",
    version: "0.1",
    name: "Test",
    areas: [],
    insights: [
      { id: "a_leads_b", watch: ["metric_a", "metric_b"], message: "A leads B." },
      { id: "c_alone", watch: ["metric_c"], message: "C on its own." },
    ],
  };
}

function status(metric: string, statusValue: MetricStatus["status"]): MetricStatus {
  return {
    area: "area1",
    metric,
    unit: "%",
    current: 1,
    previous: 1,
    target: 1,
    direction: "lower_is_better",
    tolerancePct: 10,
    owner: "",
    asOf: "",
    status: statusValue,
    change: 0,
    improving: false,
    gapPct: 0,
  };
}

describe("matchingInsights", () => {
  it("surfaces an insight when one of its watched metrics isn't on_track", () => {
    const matched = matchingInsights(pack(), [status("metric_a", "critical"), status("metric_c", "ok")]);
    expect(matched.map((i) => i.id)).toEqual(["a_leads_b"]);
  });

  it("omits an insight when all its watched metrics are on_track", () => {
    const matched = matchingInsights(pack(), [status("metric_a", "ok"), status("metric_b", "ok")]);
    expect(matched).toEqual([]);
  });

  it("matches on any one of several watched metrics", () => {
    const matched = matchingInsights(pack(), [status("metric_b", "warn")]);
    expect(matched.map((i) => i.id)).toEqual(["a_leads_b"]);
  });
});
