import { getDashboardData, type ExtraTableResult } from "@/lib/data";
import { getCurrentMembership } from "@/lib/auth";
import { isAccountsConfigured } from "@/lib/supabase/admin";
import { scopeDashboardForRole } from "@/lib/roles";
import { areaLabel, metricLabel } from "@/lib/packs/lookup";
import type { Pack } from "@/lib/packs/types";
import { areaTakeaway, buildHeadline, formatChange, formatMetricValue } from "@/lib/format";
import { buildAttentionList, computeStatus, type MetricStatus } from "@/lib/status";
import { matchingInsights } from "@/lib/insights";
import type { FeedSeries } from "@/lib/feed";
import { StatusChip } from "@/components/StatusChip";
import { TrendChart } from "@/components/charts/TrendChart";
import { RankedBarChart } from "@/components/charts/RankedBarChart";
import { StatusTable } from "@/components/StatusTable";
import { AccountHeader } from "@/components/AccountHeader";
import { StaffView } from "@/components/StaffView";
import styles from "./page.module.css";

const MAX_CHARTS_PER_AREA = 2;

// Every render is per-user (membership-scoped) and reads the session cookie,
// so this can't be prerendered into a static shell — see DECISIONS.md.
export const instant = false;

export default async function Home() {
  const membership = isAccountsConfigured() ? await getCurrentMembership() : null;
  const data = await getDashboardData(membership?.orgId ?? null);
  const scoped = scopeDashboardForRole(data, membership);

  if (membership?.role === "staff") {
    return (
      <>
        <AccountHeader membership={membership} />
        <StaffView data={scoped} />
      </>
    );
  }

  const { pack, metrics, feeds, extraTables, errors, source } = scoped;
  const allStatuses = metrics.map(computeStatus);
  const attention = buildAttentionList(metrics);
  const insights = matchingInsights(pack, allStatuses);

  const counts = {
    critical: allStatuses.filter((m) => m.status === "critical").length,
    warn: allStatuses.filter((m) => m.status === "warn").length,
    ok: allStatuses.filter((m) => m.status === "ok").length,
  };

  const title = membership?.role === "department_head" ? "Your areas" : "CEO overview";

  return (
    <>
      <AccountHeader membership={membership} />
      <main className={styles.page}>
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

      <p className={styles.headline}>{buildHeadline(pack, attention, counts)}</p>

      <div className={styles.counts}>
        <div className={`${styles.countTile} ${styles["countTile-critical"]}`}>
          <span className={styles.countIcon} aria-hidden="true">✕</span>
          <span className={styles.countNumber}>{counts.critical}</span>
          <span>Critical</span>
        </div>
        <div className={`${styles.countTile} ${styles["countTile-warn"]}`}>
          <span className={styles.countIcon} aria-hidden="true">●</span>
          <span className={styles.countNumber}>{counts.warn}</span>
          <span>On watch</span>
        </div>
        <div className={`${styles.countTile} ${styles["countTile-ok"]}`}>
          <span className={styles.countIcon} aria-hidden="true">✓</span>
          <span className={styles.countNumber}>{counts.ok}</span>
          <span>On track</span>
        </div>
      </div>

      {insights.length > 0 && (
        <section>
          <h2>Worth watching</h2>
          <ul className={styles.insightList}>
            {insights.map((insight) => (
              <li key={insight.id}>{insight.message}</li>
            ))}
          </ul>
        </section>
      )}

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
                      <a href={`#${m.area}`}>{metricLabel(pack, m.metric)}</a>
                    </td>
                    <td>{areaLabel(pack, m.area)}</td>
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
          {pack.areas.map((area) => {
            const areaMetrics = allStatuses.filter((m) => m.area === area.id);
            if (areaMetrics.length === 0) return null;
            return (
              <AreaCard
                key={area.id}
                pack={pack}
                id={area.id}
                metrics={areaMetrics}
                feed={feeds[area.id]}
                extraTables={extraTables.filter((t) => t.areaId === area.id)}
              />
            );
          })}
        </div>
      </section>
      </main>
    </>
  );
}

function AreaCard({
  pack,
  id,
  metrics,
  feed,
  extraTables,
}: {
  pack: Pack;
  id: string;
  metrics: MetricStatus[];
  feed: FeedSeries | undefined;
  extraTables: ExtraTableResult[];
}) {
  // Exceptions first: only chart the metrics that need a human, worst first.
  const chartMetrics = metrics
    .filter((m) => m.status !== "ok")
    .sort((a, b) => b.gapPct - a.gapPct)
    .slice(0, MAX_CHARTS_PER_AREA);

  return (
    <article id={id} className={styles.areaCard}>
      <h3>{areaLabel(pack, id)}</h3>
      <p>{areaTakeaway(metrics)}</p>
      <ul className={styles.tileList}>
        {metrics.map((m) => (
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

      {feed &&
        chartMetrics.map((m) => (
          <div key={m.metric} className={styles.chartSlot}>
            <TrendChart
              label={metricLabel(pack, m.metric)}
              unit={m.unit}
              months={feed.months}
              values={feed.series[m.metric] ?? []}
              target={m.target}
              direction={m.direction}
            />
          </div>
        ))}

      {extraTables.map((extra) =>
        extra.rows.length === 0 ? null : (
          <div key={extra.table.id} className={styles.chartSlot}>
            {extra.type === "ranked_bars" ? (
              <RankedBarChart title={extra.table.title} rows={extra.rows} />
            ) : (
              <StatusTable title={extra.table.title} rows={extra.rows} />
            )}
          </div>
        )
      )}
    </article>
  );
}
