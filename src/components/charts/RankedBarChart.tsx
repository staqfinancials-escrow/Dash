"use client";

import { useId, useState } from "react";
import type { RankedBarRow } from "@/lib/extra-tables";
import { formatMetricValue } from "@/lib/format";
import styles from "./RankedBarChart.module.css";

const VIEW_W = 480;
const MARGIN = { top: 8, right: 56, bottom: 8, left: 136 };
const SLOT_H = 34;
const BAR_H = 22;
const RADIUS = 4;

function roundedBarPath(x: number, y: number, width: number, height: number, radius: number): string {
  const r = Math.max(0, Math.min(radius, width, height / 2));
  return `M${x},${y} H${x + width - r} A${r},${r} 0 0 1 ${x + width},${y + r} V${y + height - r} A${r},${r} 0 0 1 ${x + width - r},${y + height} H${x} Z`;
}

/**
 * A pack-agnostic ranked-bars table (section 4's chart menu): any list of
 * {label, valuePct} rows. Section 7's "loan book by days overdue" is one
 * instance; a different pack's "top return reasons" is another, with no
 * changes needed here — only the pack config (lib/packs/types.ts) differs.
 */
export function RankedBarChart({ title, rows }: { title: string; rows: RankedBarRow[] }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const titleId = useId();

  const viewH = MARGIN.top + MARGIN.bottom + rows.length * SLOT_H;
  const plotW = VIEW_W - MARGIN.left - MARGIN.right;
  const maxValue = Math.max(...rows.map((r) => r.valuePct)) * 1.15 || 1;
  const xFor = (v: number) => (v / maxValue) * plotW;

  return (
    <figure className={styles.wrapper}>
      <figcaption className={styles.caption}>{title}</figcaption>
      <div className={styles.svgWrap}>
        <svg viewBox={`0 0 ${VIEW_W} ${viewH}`} role="img" aria-labelledby={titleId} className={styles.svg}>
          <title id={titleId}>{title}</title>
          {rows.map((row, i) => {
            const y = MARGIN.top + i * SLOT_H + (SLOT_H - BAR_H) / 2;
            const width = Math.max(xFor(row.valuePct), 2);
            return (
              <g
                key={row.label}
                tabIndex={0}
                aria-label={`${row.label}: ${formatMetricValue("%", row.valuePct)}`}
                onMouseEnter={() => setHovered(i)}
                onFocus={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
                onBlur={() => setHovered(null)}
                className={styles.row}
              >
                <rect x={0} y={y - 6} width={VIEW_W} height={BAR_H + 12} fill="transparent" />
                <text x={MARGIN.left - 8} y={y + BAR_H / 2} dy="0.32em" textAnchor="end" className={styles.rowLabel}>
                  {row.label}
                </text>
                <path
                  d={roundedBarPath(MARGIN.left, y, width, BAR_H, RADIUS)}
                  className={hovered === i ? styles.barHovered : styles.bar}
                />
                <text x={MARGIN.left + width + 6} y={y + BAR_H / 2} dy="0.32em" className={styles.valueLabel}>
                  {formatMetricValue("%", row.valuePct)}
                </text>
              </g>
            );
          })}
        </svg>

        {hovered !== null && (
          <div
            className={styles.tooltip}
            style={{
              left: `${((MARGIN.left + xFor(rows[hovered].valuePct) / 2) / VIEW_W) * 100}%`,
              top: `${((MARGIN.top + hovered * SLOT_H) / viewH) * 100}%`,
            }}
          >
            <div className={styles.tooltipTitle}>{rows[hovered].label}</div>
            <div className={styles.tooltipValue}>{formatMetricValue("%", rows[hovered].valuePct)}</div>
          </div>
        )}
      </div>

      <details className={styles.tableDetails}>
        <summary>Table view</summary>
        <table className={styles.table}>
          <caption className={styles.srOnly}>{title}</caption>
          <thead>
            <tr>
              <th scope="col">Label</th>
              <th scope="col">Share</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label}>
                <th scope="row">{row.label}</th>
                <td>{formatMetricValue("%", row.valuePct)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
