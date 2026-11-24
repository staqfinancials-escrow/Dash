import { describe, expect, it } from "vitest";
import { scopeDashboardForRole } from "./roles";
import type { Membership } from "./auth";
import type { DashboardData, ExtraTableResult } from "./data";
import type { Metric } from "./status";
import { loadPack } from "./packs/load";
import type { PackExtraTable } from "./packs/types";

function metric(area: string, name: string): Metric {
  return {
    area,
    metric: name,
    unit: "%",
    current: 5,
    previous: 5,
    target: 5,
    direction: "lower_is_better",
    tolerancePct: 10,
    owner: "Someone",
    asOf: "2026-10",
  };
}

function dashboard(): DashboardData {
  const pack = loadPack("lending");
  const criteriaTable = pack.areas.find((a) => a.id === "risk_acceptance")!.extraTables[0];
  const extraTables: ExtraTableResult[] = [
    {
      type: "status_table",
      areaId: "risk_acceptance",
      table: criteriaTable as Extract<PackExtraTable, { type: "status_table" }>,
      rows: [{ name: "x", rule: "y", value: 1, limit: 2, count: 1, status: "ok" }],
    },
  ];

  return {
    pack,
    metrics: [metric("finance", "revenue"), metric("risk_acceptance", "par30"), metric("sales", "disbursements")],
    feeds: {
      finance: { months: [], series: {} },
      risk_acceptance: { months: [], series: {} },
      sales: { months: [], series: {} },
    },
    extraTables,
    errors: [],
    source: "sample_data",
  };
}

function membership(overrides: Partial<Membership>): Membership {
  return { userId: "u1", email: "a@b.com", orgId: "org1", role: "department_head", areaIds: ["finance"], ...overrides };
}

describe("scopeDashboardForRole", () => {
  it("returns everything unchanged for a CEO", () => {
    const scoped = scopeDashboardForRole(dashboard(), membership({ role: "ceo", areaIds: [] }));
    expect(scoped.metrics).toHaveLength(3);
  });

  it("returns everything unchanged when there is no membership (accounts not configured)", () => {
    const scoped = scopeDashboardForRole(dashboard(), null);
    expect(scoped.metrics).toHaveLength(3);
  });

  it("restricts a department head to their assigned area's metrics and feeds", () => {
    const scoped = scopeDashboardForRole(dashboard(), membership({ areaIds: ["finance"] }));
    expect(scoped.metrics.map((m) => m.area)).toEqual(["finance"]);
    expect(Object.keys(scoped.feeds)).toEqual(["finance"]);
  });

  it("drops an area's extra tables unless that area is in scope", () => {
    const scoped = scopeDashboardForRole(dashboard(), membership({ areaIds: ["finance"] }));
    expect(scoped.extraTables).toEqual([]);
  });

  it("keeps an area's extra tables when that area is in scope", () => {
    const scoped = scopeDashboardForRole(dashboard(), membership({ areaIds: ["risk_acceptance"] }));
    expect(scoped.extraTables).toHaveLength(1);
  });

  it("applies the same scoping for staff as for a department head", () => {
    const scoped = scopeDashboardForRole(dashboard(), membership({ role: "staff", areaIds: ["sales"] }));
    expect(scoped.metrics.map((m) => m.area)).toEqual(["sales"]);
  });
});
