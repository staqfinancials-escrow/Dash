import { computeStatus } from "@/lib/status";
import { areaLabel, areaOrder, metricLabel } from "@/lib/packs/lookup";
import { formatChange, formatMetricValue } from "@/lib/format";
import type { DashboardData } from "@/lib/data";
import { StatusChip } from "./StatusChip";
import styles from "./StaffView.module.css";

/**
 * A staff member's own targets only — no company-wide counts, no attention
 * list, no other areas. Per principle in section 1: this should read as
 * alignment, not surveillance.
 */
export function StaffView({ data }: { data: DashboardData }) {
  const { pack } = data;
  const statuses = data.metrics.map(computeStatus);
  const areaIds = areaOrder(pack).filter((id) => statuses.some((m) => m.area === id));

  return (
    <div className={styles.wrapper}>
      <h1>My targets</h1>
      {areaIds.length === 0 ? (
        <p>No areas are assigned to you yet — ask your CEO to add you to one.</p>
      ) : (
        areaIds.map((areaId) => (
          <section key={areaId} className={styles.area}>
            <h2>{areaLabel(pack, areaId)}</h2>
            <ul className={styles.tileList}>
              {statuses
                .filter((m) => m.area === areaId)
                .map((m) => (
                  <li key={m.metric} className={styles.tile}>
                    <div className={styles.tileMain}>
                      <div className={styles.tileLabel}>{metricLabel(pack, m.metric)}</div>
                      <div className={styles.tileValue}>{formatMetricValue(m.unit, m.current)}</div>
                      <div className={styles.tileMeta}>
                        {formatChange(m)} · target {formatMetricValue(m.unit, m.target)}
                      </div>
                    </div>
                    <StatusChip status={m.status} />
                  </li>
                ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
