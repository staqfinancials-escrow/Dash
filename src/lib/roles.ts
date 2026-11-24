import type { Membership } from "./auth";
import type { DashboardData } from "./data";

/**
 * Restricts a dashboard to the areas a department head or staff member is
 * assigned to. A CEO (or no membership at all — accounts aren't configured,
 * i.e. local dev) sees everything, unchanged.
 *
 * There's no per-person target in the data model yet (section 5 only has
 * area/metric rows, not individual staff rows), so "staff" and
 * "department_head" get the same area-scoped data today; they differ only
 * in how the page renders it (see StaffView). See DECISIONS.md.
 */
export function scopeDashboardForRole(data: DashboardData, membership: Membership | null): DashboardData {
  if (!membership || membership.role === "ceo") return data;

  const allowed = new Set(membership.areaIds);

  return {
    ...data,
    metrics: data.metrics.filter((m) => allowed.has(m.area)),
    feeds: Object.fromEntries(Object.entries(data.feeds).filter(([areaId]) => allowed.has(areaId))),
    criteria: allowed.has("risk_acceptance") ? data.criteria : [],
    buckets: allowed.has("portfolio_strength") ? data.buckets : [],
  };
}
