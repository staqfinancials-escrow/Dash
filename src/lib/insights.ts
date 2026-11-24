import type { Pack, PackInsight } from "./packs/types";
import type { MetricStatus } from "./status";

/**
 * Section 4's "a few known relationships between metrics" — static messages
 * in the pack, surfaced once any metric they watch isn't on_track. Computing
 * these relationships for real (not just naming them) is explicitly future
 * work per section 7.
 */
export function matchingInsights(pack: Pack, statuses: MetricStatus[]): PackInsight[] {
  const needsAttention = new Set(statuses.filter((m) => m.status !== "ok").map((m) => m.metric));
  return pack.insights.filter((insight) => insight.watch.some((metricId) => needsAttention.has(metricId)));
}
