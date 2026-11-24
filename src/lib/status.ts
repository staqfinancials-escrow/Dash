export type Direction = "higher_is_better" | "lower_is_better";
export type Status = "ok" | "warn" | "critical";

export interface Metric {
  area: string;
  metric: string;
  unit: string;
  current: number;
  previous: number;
  target: number;
  direction: Direction;
  tolerancePct: number;
  owner: string;
  asOf: string;
}

export interface MetricStatus extends Metric {
  status: Status;
  change: number;
  improving: boolean;
  gapPct: number;
}

export function computeStatus(metric: Metric): MetricStatus {
  const { current, previous, target, direction, tolerancePct } = metric;
  const tolerance = tolerancePct / 100;
  const higherIsBetter = direction === "higher_is_better";

  const onTrack = higherIsBetter ? current >= target : current <= target;
  const onWatch = higherIsBetter
    ? current >= target * (1 - tolerance)
    : current <= target * (1 + tolerance);

  const status: Status = onTrack ? "ok" : onWatch ? "warn" : "critical";
  const change = current - previous;
  const improving = higherIsBetter ? change > 0 : change < 0;

  // A target of zero has no percentage gap to express. Meeting it is a zero
  // gap; missing it is treated as the largest possible gap so the metric
  // still sorts to the top of the attention list instead of dividing by zero.
  const gapPct =
    target === 0
      ? onTrack
        ? 0
        : Infinity
      : higherIsBetter
        ? ((target - current) / target) * 100
        : ((current - target) / target) * 100;

  return { ...metric, status, change, improving, gapPct };
}

const STATUS_RANK: Record<Status, number> = { critical: 0, warn: 1, ok: 2 };

export function buildAttentionList(metrics: Metric[]): MetricStatus[] {
  return metrics
    .map(computeStatus)
    .filter((m) => m.status !== "ok")
    .sort((a, b) => STATUS_RANK[a.status] - STATUS_RANK[b.status] || b.gapPct - a.gapPct);
}
