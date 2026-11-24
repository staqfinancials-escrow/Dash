import { metricLabel } from "./packs/lookup";
import type { Pack } from "./packs/types";
import type { MetricStatus } from "./status";

function round1(value: number): string {
  if (!Number.isFinite(value)) return value > 0 ? "∞" : "-∞";
  return (Math.round(value * 10) / 10).toString();
}

export function formatMetricValue(unit: string, value: number): string {
  switch (unit) {
    case "%":
      return `${round1(value)}%`;
    case "m":
      return `${round1(value)}m`;
    case "months":
      return `${round1(value)} months`;
    case "pts":
      return `${Math.round(value)} pts`;
    case "hrs":
      return `${round1(value)} hrs`;
    case "days":
      return `${round1(value)} days`;
    case "count":
      return Math.round(value).toLocaleString();
    default:
      return `${value}`;
  }
}

export function formatChange(m: MetricStatus): string {
  const sign = m.change > 0 ? "+" : "";
  return `${sign}${formatMetricValue(m.unit, m.change)}`;
}

function countPhrase(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function buildHeadline(
  pack: Pack,
  attention: MetricStatus[],
  counts: { critical: number; warn: number; ok: number }
): string {
  if (attention.length === 0) {
    return "Everything is on track. No metric needs attention right now.";
  }
  const worst = attention[0];
  const limitWord = worst.direction === "lower_is_better" ? "limit" : "target";
  const worstLabel = metricLabel(pack, worst.metric);

  return (
    `${countPhrase(counts.critical, "metric is", "metrics are")} critical and ` +
    `${countPhrase(counts.warn, "is", "are")} on watch. ` +
    `Furthest from target: ${worstLabel} at ${formatMetricValue(worst.unit, worst.current)}, ` +
    `${limitWord} ${formatMetricValue(worst.unit, worst.target)}.`
  );
}

export function areaTakeaway(areaMetrics: MetricStatus[]): string {
  const critical = areaMetrics.filter((m) => m.status === "critical").length;
  const warn = areaMetrics.filter((m) => m.status === "warn").length;
  if (critical === 0 && warn === 0) return "On track.";
  const parts: string[] = [];
  if (critical > 0) parts.push(countPhrase(critical, "metric critical", "metrics critical"));
  if (warn > 0) parts.push(countPhrase(warn, "on watch", "on watch"));
  return `${parts.join(", ")}.`;
}
