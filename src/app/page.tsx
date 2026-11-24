import { getDashboardData } from "@/lib/data";
import { getCurrentMembership } from "@/lib/auth";
import { isAccountsConfigured } from "@/lib/supabase/admin";
import { scopeDashboardForRole } from "@/lib/roles";
import { AREA_LABELS, AREA_ORDER, METRIC_LABELS } from "@/lib/packs/lending";
import { areaTakeaway, buildHeadline, formatChange, formatMetricValue } from "@/lib/format";
import { buildAttentionList, computeStatus, type MetricStatus } from "@/lib/status";
import type { FeedSeries } from "@/lib/feed";
import type { CriteriaBreach } from "@/lib/criteria";
import type { LoanBucket } from "@/lib/buckets";
import { StatusChip } from "@/components/StatusChip";
import { TrendChart } from "@/components/charts/TrendChart";
import { LoanBookChart } from "@/components/charts/LoanBookChart";
import { CriteriaTable } from "@/components/CriteriaTable";
import { AccountHeader } from "@/components/AccountHeader";
import { StaffView } from "@/components/StaffView";
import styles from "./page.module.css";

const MAX_CHARTS_PER_AREA = 2;

export default async function Home() {
  const membership = isAccountsConfigured() ? await getCurrentMembership() : null;
  const data = await getDashboardData(membership?.orgId ?? null);
  const scoped = scopeDashboardForRole(data, membership);

  if (membership?.role === "staff") {
    return (
      <main>
        <div className={styles.page}>
          <AccountHeader membership={membership} />
        </div>
        <StaffView data={scoped} />
      </main>
    );
  }

  const { metrics, feeds, criteria, buckets, errors, source } = scoped;
  const allStatuses = metrics.map(computeStatus);
  const attention = buildAttentionList(metrics);

  const counts = {
    critical: allStatuses.filter((m) => m.status === "critical").length,
    warn: allStatuses.filter((m) => m.status === "warn").length,
    ok: allStatuses.filter((m) => m.status === "ok").length,
  };

  const title = membership?.role === "department_head" ? "Your areas" : "CEO overview";

  return (
    <main className={styles.page}>
      <AccountHeader membership={membership} />
      <h1>{title}</h1>

      {source === "sample_data" && (
        <p className={styles.sampleBanner}>
          ⚠ Sample data — invented numbers for development, not a real customer&apos;s figures.
        </p>
      )}

      {errors.length > 0 && (
        <div className={styles.errorBanner}>
          <p>
            ⚠ {errors.length} row{errors.length === 1 ? "" : "s"} could not be read and are left out below:
          </p>
          <ul>
            {errors.map((e, i) => (
              <li key={i}>
                {e.tab}, row {e.row}, {e.field}: &quot;{e.value}&quot; ({e.reason})
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className={styles.headline}>{buildHeadline(attention, counts)}</p>

      <div className={styles.counts}>
        <div className={`${styles.countTile} ${styles["countTile-critical"]}`}>
          <span className={styles.countNumber}>{counts.critical}</span>
          <span>Critical</span>
        </div>
        <div className={`${styles.countTile} ${styles["countTile-warn"]}`}>
          <span className={styles.countNumber}>{counts.warn}</span>
          <span>On watch</span>
        </div>
        <div className={`${styles.countTile} ${styles["countTile-ok"]}`}>
          <span className={styles.countNumber}>{counts.ok}</span>
          <span>On track</span>
        </div>
      </div>

      <section>
        <h2>Needs your attention</h2>
        {attention.length === 0 ? (
          <p>Nothing needs attention right now.</p>
        ) : (
          <div className={styles.tableScroll}>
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
          </div>
        )}
      </section>

      <section>
        <h2>Areas</h2>
        <div className={styles.areaGrid}>
          {AREA_ORDER.map((areaId) => {
            const areaMetrics = allStatuses.filter((m) => m.area === areaId);
            if (areaMetrics.length === 0) return null;
            return (
              <AreaCard
                key={areaId}
                id={areaId}
                metrics={areaMetrics}
                feed={feeds[areaId]}
                criteria={areaId === "risk_acceptance" ? criteria : undefined}
                buckets={areaId === "portfolio_strength" ? buckets : undefined}
              />
            );
          })}
        </div>
      </section>
    </main>
  );
}

function AreaCard({
  id,
  metrics,
  feed,
  criteria,
  buckets,
}: {
  id: string;
  metrics: MetricStatus[];
  feed: FeedSeries | undefined;
  criteria?: CriteriaBreach[];
  buckets?: LoanBucket[];
}) {
  // Exceptions first: only chart the metrics that need a human, worst first.
  const chartMetrics = metrics
    .filter((m) => m.status !== "ok")
    .sort((a, b) => b.gapPct - a.gapPct)
    .slice(0, MAX_CHARTS_PER_AREA);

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

      {feed &&
        chartMetrics.map((m) => (
          <div key={m.metric} className={styles.chartSlot}>
            <TrendChart
              label={METRIC_LABELS[m.metric] ?? m.metric}
              unit={m.unit}
              months={feed.months}
              values={feed.series[m.metric] ?? []}
              target={m.target}
              direction={m.direction}
            />
          </div>
        ))}

      {criteria && criteria.length > 0 && (
        <div className={styles.chartSlot}>
          <CriteriaTable criteria={criteria} />
        </div>
      )}

      {buckets && buckets.length > 0 && (
        <div className={styles.chartSlot}>
          <LoanBookChart buckets={buckets} />
        </div>
      )}
    </article>
  );
}
