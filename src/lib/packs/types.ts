import type { Direction } from "../status";

export interface PackMetric {
  id: string;
  name: string;
  unit: string;
  /** Reserved for a future per-metric chart choice (section 4's chart menu); only one style exists today. */
  chart?: string;
}

interface RankedBarsTable {
  id: string;
  type: "ranked_bars";
  title: string;
  /** Sheet tab this table reads, same shape rules as a feed tab (one row per entry). */
  tab: string;
  labelColumn: string;
  valuePctColumn: string;
}

interface StatusTableColumn {
  id: string;
  type: "status_table";
  title: string;
  tab: string;
  nameColumn: string;
  ruleColumn?: string;
  valueColumn: string;
  limitColumn: string;
  countColumn?: string;
  /** Default rule for rows in this table — there's no per-row direction/tolerance in the sheet (section 7's "extra tables" are summaries, not scorecard rows). */
  direction: Direction;
  tolerancePct: number;
}

export type PackExtraTable = RankedBarsTable | StatusTableColumn;

export interface PackArea {
  id: string;
  name: string;
  ownerRole: string;
  feedTab: string;
  metrics: PackMetric[];
  extraTables: PackExtraTable[];
}

export interface PackInsight {
  id: string;
  /** Metric ids this insight watches; shown when any of them isn't on_track. */
  watch: string[];
  message: string;
}

export interface Pack {
  id: string;
  version: string;
  name: string;
  areas: PackArea[];
  insights: PackInsight[];
}
