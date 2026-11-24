import type { Pack } from "./types";

/**
 * Pure label lookups on an already-loaded Pack — no fs/yaml here, unlike
 * load.ts, so this is safe to import from a client component (TrendChart
 * and RankedBarChart format values via lib/format.ts, which needs these).
 */

export function areaLabel(pack: Pack, areaId: string): string {
  return pack.areas.find((a) => a.id === areaId)?.name ?? areaId;
}

export function metricLabel(pack: Pack, metricId: string): string {
  for (const area of pack.areas) {
    const metric = area.metrics.find((m) => m.id === metricId);
    if (metric) return metric.name;
  }
  return metricId;
}

export function areaOrder(pack: Pack): string[] {
  return pack.areas.map((a) => a.id);
}
