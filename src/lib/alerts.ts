import { areaLabel, metricLabel } from "./packs/lookup";
import type { Pack } from "./packs/types";
import { buildAttentionList, computeStatus, type Metric, type MetricStatus } from "./status";
import { buildHeadline, formatChange, formatMetricValue } from "./format";
import type { DashboardData } from "./data";

/**
 * Metrics that are critical now but weren't last period, based on the
 * scorecard's own current/previous pair. There's no metric store yet
 * (section 4) to track exactly when an alert last fired, so this is a
 * month-over-month approximation: it stays accurate as long as the digest
 * runs no more than once between sheet updates. See DECISIONS.md.
 */
export function detectNewlyCritical(metrics: Metric[]): MetricStatus[] {
  return metrics
    .map((metric) => {
      const current = computeStatus(metric);
      const previous = computeStatus({ ...metric, current: metric.previous });
      return { current, wasNewlyCritical: current.status === "critical" && previous.status !== "critical" };
    })
    .filter((m) => m.wasNewlyCritical)
    .map((m) => m.current);
}

function metricLine(pack: Pack, m: MetricStatus): string {
  const label = metricLabel(pack, m.metric);
  const area = areaLabel(pack, m.area);
  return `${label} (${area}): ${formatMetricValue(m.unit, m.current)}, target ${formatMetricValue(m.unit, m.target)}, ${formatChange(m)}, owner ${m.owner}`;
}

export interface DigestEmail {
  subject: string;
  text: string;
  html: string;
}

export function buildDigestEmail(data: DashboardData): DigestEmail {
  const allStatuses = data.metrics.map(computeStatus);
  const attention = buildAttentionList(data.metrics);
  const newlyCritical = detectNewlyCritical(data.metrics);

  const counts = {
    critical: allStatuses.filter((m) => m.status === "critical").length,
    warn: allStatuses.filter((m) => m.status === "warn").length,
    ok: allStatuses.filter((m) => m.status === "ok").length,
  };

  const headline = buildHeadline(data.pack, attention, counts);
  const subject = `Weekly digest: ${counts.critical} critical, ${counts.warn} on watch`;

  const textSections = [headline, ""];

  if (newlyCritical.length > 0) {
    textSections.push("New this week (just went critical):");
    textSections.push(...newlyCritical.map((m) => `- ${metricLine(data.pack, m)}`));
    textSections.push("");
  }

  if (attention.length > 0) {
    textSections.push("Needs your attention:");
    textSections.push(...attention.map((m) => `- [${m.status}] ${metricLine(data.pack, m)}`));
  } else {
    textSections.push("Nothing needs attention right now.");
  }

  const text = textSections.join("\n");

  const html = `
    <div style="font-family: system-ui, -apple-system, sans-serif; color: #0b0b0b;">
      <p>${escapeHtml(headline)}</p>
      ${
        newlyCritical.length > 0
          ? `<h3>New this week (just went critical)</h3><ul>${newlyCritical
              .map((m) => `<li>${escapeHtml(metricLine(data.pack, m))}</li>`)
              .join("")}</ul>`
          : ""
      }
      <h3>Needs your attention</h3>
      ${
        attention.length > 0
          ? `<ul>${attention.map((m) => `<li>[${m.status}] ${escapeHtml(metricLine(data.pack, m))}</li>`).join("")}</ul>`
          : "<p>Nothing needs attention right now.</p>"
      }
    </div>
  `.trim();

  return { subject, text, html };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
