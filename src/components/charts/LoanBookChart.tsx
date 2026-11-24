"use client";

import { useId, useState } from "react";
import type { LoanBucket } from "@/lib/buckets";
import { formatMetricValue } from "@/lib/format";
import styles from "./LoanBookChart.module.css";

const VIEW_W = 480;
const MARGIN = { top: 8, right: 56, bottom: 8, left: 136 };
const SLOT_H = 34;
const BAR_H = 22;
const RADIUS = 4;

function roundedBarPath(x: number, y: number, width: number, height: number, radius: number): string {
  const r = Math.max(0, Math.min(radius, width, height / 2));
  return `M${x},${y} H${x + width - r} A${r},${r} 0 0 1 ${x + width},${y + r} V${y + height - r} A${r},${r} 0 0 1 ${x + width - r},${y + height} H${x} Z`;
}

/** The loan book broken down by days overdue (section 3's "loans by days overdue" chart). */
export function LoanBookChart({ buckets }: { buckets: LoanBucket[] }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const titleId = useId();

  const viewH = MARGIN.top + MARGIN.bottom + buckets.length * SLOT_H;
  const plotW = VIEW_W - MARGIN.left - MARGIN.right;
  const maxValue = Math.max(...buckets.map((b) => b.sharePct)) * 1.15 || 1;
  const xFor = (v: number) => (v / maxValue) * plotW;

  return (
    <figure className={styles.wrapper}>
      <figcaption className={styles.caption}>Loan book by days overdue</figcaption>
      <div className={styles.svgWrap}>
        <svg viewBox={`0 0 ${VIEW_W} ${viewH}`} role="img" aria-labelledby={titleId} className={styles.svg}>
          <title id={titleId}>Share of the loan book in each days-overdue bucket</title>
          {buckets.map((b, i) => {
            const y = MARGIN.top + i * SLOT_H + (SLOT_H - BAR_H) / 2;
            const width = Math.max(xFor(b.sharePct), 2);
            return (
              <g
                key={b.bucket}
                tabIndex={0}
                aria-label={`${b.bucket}: ${formatMetricValue("%", b.sharePct)} of the book, ${formatMetricValue("m", b.amountM)}, ${b.count.toLocaleString()} loans`}
                onMouseEnter={() => setHovered(i)}
                onFocus={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
                onBlur={() => setHovered(null)}
                className={styles.row}
              >
                <rect x={0} y={y - 6} width={VIEW_W} height={BAR_H + 12} fill="transparent" />
                <text x={MARGIN.left - 8} y={y + BAR_H / 2} dy="0.32em" textAnchor="end" className={styles.rowLabel}>
                  {b.bucket}
                </text>
                <path
                  d={roundedBarPath(MARGIN.left, y, width, BAR_H, RADIUS)}
                  className={hovered === i ? styles.barHovered : styles.bar}
                />
                <text x={MARGIN.left + width + 6} y={y + BAR_H / 2} dy="0.32em" className={styles.valueLabel}>
                  {formatMetricValue("%", b.sharePct)}
                </text>
              </g>
            );
          })}
        </svg>

        {hovered !== null && (
          <div
            className={styles.tooltip}
            style={{
              left: `${((MARGIN.left + xFor(buckets[hovered].sharePct) / 2) / VIEW_W) * 100}%`,
              top: `${((MARGIN.top + hovered * SLOT_H) / viewH) * 100}%`,
            }}
          >
            <div className={styles.tooltipTitle}>{buckets[hovered].bucket}</div>
            <div className={styles.tooltipValue}>{formatMetricValue("%", buckets[hovered].sharePct)} of book</div>
            <div className={styles.tooltipMeta}>
              {formatMetricValue("m", buckets[hovered].amountM)} · {buckets[hovered].count.toLocaleString()} loans
            </div>
          </div>
        )}
      </div>

      <details className={styles.tableDetails}>
        <summary>Table view</summary>
        <table className={styles.table}>
          <caption className={styles.srOnly}>Loan book by days overdue</caption>
          <thead>
            <tr>
              <th scope="col">Bucket</th>
              <th scope="col">Share of book</th>
              <th scope="col">Amount</th>
              <th scope="col">Loans</th>
            </tr>
          </thead>
          <tbody>
            {buckets.map((b) => (
              <tr key={b.bucket}>
                <th scope="row">{b.bucket}</th>
                <td>{formatMetricValue("%", b.sharePct)}</td>
                <td>{formatMetricValue("m", b.amountM)}</td>
                <td>{b.count.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
