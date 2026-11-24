#!/usr/bin/env python3
"""Regenerate the retail-pack sample data described in packs/retail.yaml.

Usage: python3 generate_retail_sample_data.py <output-folder>

M5's second sector pack, built to prove the pack architecture: a Store
Manager's stockouts climb for several months, and conversion follows down a
little later — the same shape as the lending pack's override/PAR30 story,
on an unrelated business with its own areas and metrics. All values are
invented. Re-running this script always produces the same files.
"""
import csv
import math
import sys
from pathlib import Path

MONTHS = [
    "2025-11", "2025-12", "2026-01", "2026-02", "2026-03", "2026-04",
    "2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10",
]
N = len(MONTHS)
AS_OF = MONTHS[-1]


def linear(i, start, end):
    return start + (end - start) * i / (N - 1)


def wiggle(i, phase, amplitude):
    return math.sin(i * 0.9 + phase) * amplitude


def flat_then_rise(i, flat_until, flat_value, end_value):
    if i <= flat_until:
        return flat_value
    steps = (N - 1) - flat_until
    return flat_value + (end_value - flat_value) * (i - flat_until) / steps


METRICS = [
    dict(area="sales", feed_tab="sales", column="revenue", unit="m",
         direction="higher_is_better", target=120, tolerance_pct=5, owner="Store Manager",
         decimals=1, fn=lambda i: linear(i, 108, 128) + wiggle(i, 0.2, 3)),
    dict(area="sales", feed_tab="sales", column="foot_traffic", unit="count",
         direction="higher_is_better", target=8000, tolerance_pct=5, owner="Store Manager",
         decimals=0, fn=lambda i: linear(i, 7200, 8600) + wiggle(i, 1.5, 150)),
    dict(area="sales", feed_tab="sales", column="conversion_rate", unit="%",
         direction="higher_is_better", target=22, tolerance_pct=5, owner="Store Manager",
         decimals=1, fn=lambda i: flat_then_rise(i, 3, 24.0, 16.0) + (wiggle(i, 0.7, 0.4) if i < N - 1 else 0)),

    dict(area="inventory", feed_tab="inventory", column="stockout_rate", unit="%",
         direction="lower_is_better", target=3, tolerance_pct=10, owner="Inventory Manager",
         decimals=1, fn=lambda i: linear(i, 2.0, 9.0) + wiggle(i, 0.2, 0.3)),
    dict(area="inventory", feed_tab="inventory", column="inventory_turnover_days", unit="days",
         direction="lower_is_better", target=45, tolerance_pct=10, owner="Inventory Manager",
         decimals=0, fn=lambda i: linear(i, 42, 50) + wiggle(i, 1.0, 2)),
    dict(area="inventory", feed_tab="inventory", column="shrinkage_rate", unit="%",
         direction="lower_is_better", target=1.5, tolerance_pct=10, owner="Inventory Manager",
         decimals=1, fn=lambda i: linear(i, 1.3, 1.6) + wiggle(i, 2.0, 0.1)),

    dict(area="staffing", feed_tab="staffing", column="staff_turnover_rate", unit="%",
         direction="lower_is_better", target=15, tolerance_pct=10, owner="HR Manager",
         decimals=1, fn=lambda i: linear(i, 10.0, 22.0) + wiggle(i, 0.4, 0.5)),
    dict(area="staffing", feed_tab="staffing", column="scheduled_hours_accuracy", unit="%",
         direction="higher_is_better", target=92, tolerance_pct=5, owner="HR Manager",
         decimals=1, fn=lambda i: linear(i, 93, 90) + wiggle(i, 1.2, 0.6)),
    dict(area="staffing", feed_tab="staffing", column="overtime_hours", unit="hrs",
         direction="lower_is_better", target=40, tolerance_pct=10, owner="HR Manager",
         decimals=0, fn=lambda i: linear(i, 36, 46) + wiggle(i, 1.8, 2)),

    dict(area="customer_experience", feed_tab="cx", column="customer_satisfaction", unit="%",
         direction="higher_is_better", target=88, tolerance_pct=5, owner="Customer Experience Lead",
         decimals=1, fn=lambda i: flat_then_rise(i, 4, 90.0, 78.0) + (wiggle(i, 0.5, 0.5) if i < N - 1 else 0)),
    dict(area="customer_experience", feed_tab="cx", column="nps", unit="pts",
         direction="higher_is_better", target=50, tolerance_pct=10, owner="Customer Experience Lead",
         decimals=0, fn=lambda i: linear(i, 56, 42) + wiggle(i, 0.9, 2)),
    dict(area="customer_experience", feed_tab="cx", column="return_rate", unit="%",
         direction="lower_is_better", target=8, tolerance_pct=10, owner="Customer Experience Lead",
         decimals=1, fn=lambda i: linear(i, 7.0, 9.5) + wiggle(i, 1.6, 0.3)),
]

RETURN_REASONS = [
    dict(reason="Wrong size", share_pct=34.0),
    dict(reason="Changed mind", share_pct=22.0),
    dict(reason="Defective item", share_pct=18.0),
    dict(reason="Arrived late", share_pct=14.0),
    dict(reason="Other", share_pct=12.0),
]


def write_csv(path, fieldnames, rows):
    with path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)


def main():
    if len(sys.argv) != 2:
        sys.exit("Usage: python3 generate_retail_sample_data.py <output-folder>")
    out_dir = Path(sys.argv[1])
    out_dir.mkdir(parents=True, exist_ok=True)

    series_by_metric = {
        m["column"]: [round(m["fn"](i), m["decimals"]) for i in range(N)]
        for m in METRICS
    }

    feed_tabs = {}
    for m in METRICS:
        feed_tabs.setdefault(m["feed_tab"], []).append(m)

    for feed_tab, metrics in feed_tabs.items():
        columns = [m["column"] for m in metrics]
        rows = [
            {"month": MONTHS[i], **{c: series_by_metric[c][i] for c in columns}}
            for i in range(N)
        ]
        write_csv(out_dir / f"{feed_tab}.csv", ["month", *columns], rows)

    scorecard_rows = [
        {
            "area": m["area"],
            "metric": m["column"],
            "unit": m["unit"],
            "current": series_by_metric[m["column"]][-1],
            "previous": series_by_metric[m["column"]][-2],
            "target": m["target"],
            "direction": m["direction"],
            "tolerance_pct": m["tolerance_pct"],
            "owner": m["owner"],
            "as_of": AS_OF,
        }
        for m in METRICS
    ]
    write_csv(
        out_dir / "scorecard.csv",
        ["area", "metric", "unit", "current", "previous", "target", "direction", "tolerance_pct", "owner", "as_of"],
        scorecard_rows,
    )

    write_csv(out_dir / "returns.csv", ["reason", "share_pct"], RETURN_REASONS)

    print(f"Wrote {len(feed_tabs) + 2} sample-data CSVs to {out_dir}")


if __name__ == "__main__":
    main()
