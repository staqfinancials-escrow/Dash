import { getScorecard } from "@/lib/data";
import { AREA_LABELS, AREA_ORDER, METRIC_LABELS } from "@/lib/packs/lending";
import { areaTakeaway, buildHeadline, formatChange, formatMetricValue } from "@/lib/format";
import { buildAttentionList, computeStatus, type MetricStatus, type Status } from "@/lib/status";
import styles from "./page.module.css";

const STATUS_LABEL: Record<Status, string> = {
  critical: "Critical",
  warn: "On watch",
  ok: "On track",
};

const STATUS_ICON: Record<Status, string> = {
  critical: "✕",
  warn: "●",
  ok: "✓",
};

function StatusChip({ status }: { status: Status }) {
  return (
    <span className={`${styles.chip} ${styles[`chip-${status}`]}`}>
      <span aria-hidden="true">{STATUS_ICON[status]}</span> {STATUS_LABEL[status]}
    </span>
  );
}

export default async function Home() {
  const { metrics, errors, source } = await getScorecard();
  const allStatuses = metrics.map(computeStatus);
  const attention = buildAttentionList(metrics);

  const counts = {
    critical: allStatuses.filter((m) => m.status === "critical").length,
    warn: allStatuses.filter((m) => m.status === "warn").length,
    ok: allStatuses.filter((m) => m.status === "ok").length,
  };

  return (
    <main className={styles.page}>
      <h1>CEO overview</h1>

      {source === "sample_data" && (
        <p className={styles.sampleBanner}>
          ⚠ Sample data — invented numbers for development, not a real customer&apos;s figures.
        </p>
      )}

      {errors.length > 0 && (
        <div className={styles.errorBanner}>
          <p>
            ⚠ {errors.length} row{errors.length === 1 ? "" : "s"} in the scorecard could not be read and
            are left out below:
          </p>
          <ul>
            {errors.map((e) => (
              <li key={`${e.row}-${e.field}`}>
                Row {e.row}, {e.field}: &quot;{e.value}&quot; ({e.reason})
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className={styles.headline}>{buildHeadline(attention, counts)}</p>

      <div className={styles.counts}>
        <div className={`${styles.countTile} ${styles["chip-critical"]}`}>
          <span className={styles.countNumber}>{counts.critical}</span>
          <span>Critical</span>
        </div>
        <div className={`${styles.countTile} ${styles["chip-warn"]}`}>
          <span className={styles.countNumber}>{counts.warn}</span>
          <span>On watch</span>
        </div>
        <div className={`${styles.countTile} ${styles["chip-ok"]}`}>
          <span className={styles.countNumber}>{counts.ok}</span>
          <span>On track</span>
        </div>
      </div>

      <section>
        <h2>Needs your attention</h2>
        {attention.length === 0 ? (
          <p>Nothing needs attention right now.</p>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Status</th>
                <th>Metric</th>
                <th>Area</th>
                <th>Value</th>
                <th>Target</th>
                <th>Change vs last month</th>
                <th>Owner</th>
              </tr>
            </thead>
            <tbody>
              {attention.map((m) => (
                <tr key={`${m.area}-${m.metric}`}>
                  <td>
                    <StatusChip status={m.status} />
                  </td>
                  <td>
                    <a href={`#${m.area}`}>{METRIC_LABELS[m.metric] ?? m.metric}</a>
                  </td>
                  <td>{AREA_LABELS[m.area] ?? m.area}</td>
                  <td>{formatMetricValue(m.unit, m.current)}</td>
                  <td>{formatMetricValue(m.unit, m.target)}</td>
                  <td>{formatChange(m)}</td>
                  <td>{m.owner}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section>
        <h2>Areas</h2>
        <div className={styles.areaGrid}>
          {AREA_ORDER.map((areaId) => {
            const areaMetrics = allStatuses.filter((m) => m.area === areaId);
            if (areaMetrics.length === 0) return null;
            return <AreaCard key={areaId} id={areaId} metrics={areaMetrics} />;
          })}
        </div>
      </section>
    </main>
  );
}

function AreaCard({ id, metrics }: { id: string; metrics: MetricStatus[] }) {
  return (
    <article id={id} className={styles.areaCard}>
      <h3>{AREA_LABELS[id] ?? id}</h3>
      <p>{areaTakeaway(metrics)}</p>
      <ul className={styles.tileList}>
        {metrics.map((m) => (
          <li key={m.metric} className={styles.tile}>
            <div className={styles.tileLabel}>{METRIC_LABELS[m.metric] ?? m.metric}</div>
            <div className={styles.tileValue}>{formatMetricValue(m.unit, m.current)}</div>
            <div className={styles.tileMeta}>
              {formatChange(m)} · target {formatMetricValue(m.unit, m.target)}
            </div>
            <StatusChip status={m.status} />
          </li>
        ))}
      </ul>
    </article>
  );
}
