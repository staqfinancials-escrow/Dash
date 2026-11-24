"use client";

import { useId, useState } from "react";
import { formatMetricValue } from "@/lib/format";
import type { Direction } from "@/lib/status";
import styles from "./TrendChart.module.css";

interface TrendChartProps {
  label: string;
  unit: string;
  months: string[];
  values: (number | null)[];
  target: number;
  direction: Direction;
}

const VIEW_W = 480;
const VIEW_H = 220;
const MARGIN = { top: 16, right: 16, bottom: 28, left: 44 };
const PLOT_W = VIEW_W - MARGIN.left - MARGIN.right;
const PLOT_H = VIEW_H - MARGIN.top - MARGIN.bottom;

function paddedRange(values: number[]): [number, number] {
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (min === max) return [min - 1, max + 1];
  const pad = (max - min) * 0.15;
  return [min - pad, max + pad];
}

/** A single metric's monthly trend: one axis, a target reference line, a tooltip, and a table-view twin. */
export function TrendChart({ label, unit, months, values, target, direction }: TrendChartProps) {
  const [hovered, setHovered] = useState<number | null>(null);
  const titleId = useId();

  const known = values.filter((v): v is number => v !== null);
  const [min, max] = paddedRange([...known, target]);

  const xFor = (i: number) =>
    MARGIN.left + (months.length <= 1 ? PLOT_W / 2 : (i / (months.length - 1)) * PLOT_W);
  const yFor = (v: number) => MARGIN.top + (1 - (v - min) / (max - min)) * PLOT_H;

  const positions = months.map((_, i) => xFor(i));
  const sliceBounds = months.map((_, i) => ({
    start: i === 0 ? MARGIN.left : (positions[i - 1] + positions[i]) / 2,
    end: i === months.length - 1 ? VIEW_W - MARGIN.right : (positions[i] + positions[i + 1]) / 2,
  }));

  let linePath = "";
  let drawing = false;
  values.forEach((v, i) => {
    if (v === null) {
      drawing = false;
      return;
    }
    linePath += `${drawing ? "L" : "M"}${xFor(i).toFixed(1)},${yFor(v).toFixed(1)} `;
    drawing = true;
  });

  let lastKnownIndex = -1;
  for (let i = values.length - 1; i >= 0; i--) {
    if (values[i] !== null) {
      lastKnownIndex = i;
      break;
    }
  }
  const lastKnownValue = lastKnownIndex >= 0 ? values[lastKnownIndex] : null;

  const gridTicks = [0.2, 0.5, 0.8].map((f) => min + (max - min) * f);
  const targetY = yFor(target);
  const limitWord = direction === "lower_is_better" ? "Limit" : "Target";

  const hoveredValue = hovered !== null ? values[hovered] : null;

  return (
    <figure className={styles.wrapper}>
      <figcaption className={styles.caption}>{label}</figcaption>
      <div className={styles.svgWrap}>
        <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} role="img" aria-labelledby={titleId} className={styles.svg}>
          <title id={titleId}>
            {`${label}, ${months[0]} to ${months[months.length - 1]}, ${limitWord.toLowerCase()} ${formatMetricValue(unit, target)}`}
          </title>

          {gridTicks.map((tick) => (
            <g key={tick}>
              <line
                x1={MARGIN.left}
                x2={VIEW_W - MARGIN.right}
                y1={yFor(tick)}
                y2={yFor(tick)}
                className={styles.gridline}
              />
              <text x={MARGIN.left - 6} y={yFor(tick)} dy="0.32em" textAnchor="end" className={styles.axisLabel}>
                {formatMetricValue(unit, tick)}
              </text>
            </g>
          ))}

          <line x1={MARGIN.left} x2={VIEW_W - MARGIN.right} y1={targetY} y2={targetY} className={styles.targetLine} />
          <text x={VIEW_W - MARGIN.right} y={targetY - 4} textAnchor="end" className={styles.targetLabel}>
            {limitWord} {formatMetricValue(unit, target)}
          </text>

          {linePath && <path d={linePath.trim()} className={styles.line} fill="none" />}

          {lastKnownIndex >= 0 && lastKnownValue !== null && (
            <>
              <circle cx={xFor(lastKnownIndex)} cy={yFor(lastKnownValue)} r={5} className={styles.endMarker} />
              <text x={xFor(lastKnownIndex) + 8} y={yFor(lastKnownValue)} dy="0.32em" className={styles.endLabel}>
                {formatMetricValue(unit, lastKnownValue)}
              </text>
            </>
          )}

          {hovered !== null && (
            <line
              x1={xFor(hovered)}
              x2={xFor(hovered)}
              y1={MARGIN.top}
              y2={VIEW_H - MARGIN.bottom}
              className={styles.crosshair}
            />
          )}

          {months.map((month, i) => (
            <rect
              key={`${month}-${i}`}
              x={sliceBounds[i].start}
              y={MARGIN.top}
              width={Math.max(sliceBounds[i].end - sliceBounds[i].start, 1)}
              height={PLOT_H}
              fill="transparent"
              tabIndex={0}
              aria-label={values[i] === null ? `${month}: no data` : `${month}: ${formatMetricValue(unit, values[i] as number)}`}
              onMouseEnter={() => setHovered(i)}
              onFocus={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
              onBlur={() => setHovered(null)}
            />
          ))}
        </svg>

        {hovered !== null && (
          <div
            className={styles.tooltip}
            style={{
              left: `${(xFor(hovered) / VIEW_W) * 100}%`,
              top: `${((hoveredValue !== null ? yFor(hoveredValue) : MARGIN.top) / VIEW_H) * 100}%`,
            }}
          >
            <div className={styles.tooltipMonth}>{months[hovered]}</div>
            <div className={styles.tooltipValue}>
              {hoveredValue === null ? "No data" : formatMetricValue(unit, hoveredValue)}
            </div>
          </div>
        )}
      </div>

      <details className={styles.tableDetails}>
        <summary>Table view</summary>
        <table className={styles.table}>
          <caption className={styles.srOnly}>{label} by month</caption>
          <thead>
            <tr>
              <th scope="col">Month</th>
              <th scope="col">Value</th>
            </tr>
          </thead>
          <tbody>
            {months.map((month, i) => (
              <tr key={month}>
                <th scope="row">{month}</th>
                <td>{values[i] === null ? "No data" : formatMetricValue(unit, values[i] as number)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
