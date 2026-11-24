#!/usr/bin/env python3
"""Regenerate the lending-pack sample data described in PRODUCT_BRIEF.md (sections 5 and 7).

Usage: python3 generate_sample_data.py <output-folder>

All values are invented. They encode the section 3 story on purpose: the policy
override rate climbs steadily for several months, and PAR30 / NPL follow a few
months later. Re-running this script always produces the same files.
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


# Each metric is a (month index -> value) function, deliberately simple and
# transparent rather than randomised, so the story in PRODUCT_BRIEF.md section 3
# and the relationships in section 7 are easy to trace back to a formula.
METRICS = [
    dict(area="sales", feed_tab="sales", column="disbursements", unit="m",
         direction="higher_is_better", target=450, tolerance_pct=5, owner="Head of Sales",
         decimals=1, fn=lambda i: linear(i, 400, 480) + wiggle(i, 0.1, 4)),
    dict(area="sales", feed_tab="sales", column="conversion_rate", unit="%",
         direction="higher_is_better", target=40, tolerance_pct=5, owner="Head of Sales",
         decimals=1, fn=lambda i: linear(i, 38.5, 36.0) + wiggle(i, 1.0, 0.6)),
    dict(area="sales", feed_tab="sales", column="new_customers", unit="count",
         direction="higher_is_better", target=1250, tolerance_pct=5, owner="Head of Sales",
         decimals=0, fn=lambda i: linear(i, 1100, 1300) + wiggle(i, 2.0, 25)),

    dict(area="finance", feed_tab="finance", column="revenue", unit="m",
         direction="higher_is_better", target=85, tolerance_pct=5, owner="CFO",
         decimals=1, fn=lambda i: linear(i, 75, 95) + wiggle(i, 0.3, 2)),
    dict(area="finance", feed_tab="finance", column="cost_to_income_ratio", unit="%",
         direction="lower_is_better", target=55, tolerance_pct=10, owner="CFO",
         decimals=1, fn=lambda i: linear(i, 54, 57) + wiggle(i, 1.4, 0.8)),
    dict(area="finance", feed_tab="finance", column="liquidity_buffer", unit="months",
         direction="higher_is_better", target=3.0, tolerance_pct=10, owner="CFO",
         decimals=1, fn=lambda i: linear(i, 3.4, 2.6) + wiggle(i, 0.6, 0.1)),

    dict(area="customer_experience", feed_tab="cx", column="customer_satisfaction", unit="%",
         direction="higher_is_better", target=85, tolerance_pct=5, owner="Head of Customer Experience",
         decimals=1, fn=lambda i: linear(i, 88, 76) + wiggle(i, 0.5, 1)),
    dict(area="customer_experience", feed_tab="cx", column="nps", unit="pts",
         direction="higher_is_better", target=45, tolerance_pct=10, owner="Head of Customer Experience",
         decimals=0, fn=lambda i: linear(i, 54, 36) + wiggle(i, 0.9, 2)),
    dict(area="customer_experience", feed_tab="cx", column="complaint_resolution_time", unit="hrs",
         direction="lower_is_better", target=48, tolerance_pct=10, owner="Head of Customer Experience",
         decimals=1, fn=lambda i: linear(i, 38, 62) + wiggle(i, 1.8, 2)),

    dict(area="social_media", feed_tab="social", column="engagement_rate", unit="%",
         direction="higher_is_better", target=4.0, tolerance_pct=10, owner="Head of Marketing",
         decimals=2, fn=lambda i: linear(i, 4.1, 3.9) + wiggle(i, 2.1, 0.15)),
    dict(area="social_media", feed_tab="social", column="leads_from_social", unit="count",
         direction="higher_is_better", target=550, tolerance_pct=10, owner="Head of Marketing",
         decimals=0, fn=lambda i: linear(i, 480, 610) + wiggle(i, 2.6, 15)),
    dict(area="social_media", feed_tab="social", column="positive_sentiment", unit="%",
         direction="higher_is_better", target=70, tolerance_pct=5, owner="Head of Marketing",
         decimals=1, fn=lambda i: linear(i, 73, 68) + wiggle(i, 0.4, 1)),

    dict(area="risk_acceptance", feed_tab="risk", column="criteria_pass_rate", unit="%",
         direction="higher_is_better", target=90, tolerance_pct=5, owner="Head of Risk",
         decimals=1, fn=lambda i: linear(i, 93, 82) + wiggle(i, 1.1, 0.8)),
    dict(area="risk_acceptance", feed_tab="risk", column="policy_override_rate", unit="%",
         direction="lower_is_better", target=5.0, tolerance_pct=10, owner="Head of Risk",
         decimals=1, fn=lambda i: linear(i, 3.5, 9.0) + wiggle(i, 0.2, 0.3)),
    dict(area="risk_acceptance", feed_tab="risk", column="incomplete_kyc_rate", unit="%",
         direction="lower_is_better", target=2.0, tolerance_pct=10, owner="Head of Risk",
         decimals=1, fn=lambda i: linear(i, 1.5, 2.6) + wiggle(i, 1.6, 0.15)),

    dict(area="portfolio_strength", feed_tab="portfolio", column="par30", unit="%",
         direction="lower_is_better", target=7.0, tolerance_pct=10, owner="Head of Collections",
         decimals=1, fn=lambda i: flat_then_rise(i, 3, 6.3, 8.9) + (wiggle(i, 0.7, 0.1) if i < N - 1 else 0)),
    dict(area="portfolio_strength", feed_tab="portfolio", column="npl_ratio", unit="%",
         direction="lower_is_better", target=4.0, tolerance_pct=10, owner="Head of Collections",
         decimals=1, fn=lambda i: flat_then_rise(i, 4, 3.0, 5.3) + (wiggle(i, 0.9, 0.08) if i < N - 1 else 0)),
    dict(area="portfolio_strength", feed_tab="portfolio", column="collection_efficiency", unit="%",
         direction="higher_is_better", target=96, tolerance_pct=5, owner="Head of Collections",
         decimals=1, fn=lambda i: flat_then_rise(i, 5, 97.0, 92.2) + (wiggle(i, 1.3, 0.2) if i < N - 1 else 0)),
]

# Static snapshot tables, as of AS_OF. Hand-picked so they foot to the portfolio
# feed tab's par30 (8.9%) and npl_ratio (5.3%) for the final month.
CRITERIA_BREACHES = [
    dict(criterion="Debt-to-income", rule="DTI <= 45%", share_breaching_pct=6.2, limit_pct=5.0, count=38),
    dict(criterion="Minimum credit score", rule="Score >= 620", share_breaching_pct=4.5, limit_pct=3.0, count=27),
    dict(criterion="Employment verification", rule="Verified income required", share_breaching_pct=3.1, limit_pct=2.0, count=19),
    dict(criterion="Collateral coverage", rule="Collateral >= 120% of loan", share_breaching_pct=7.8, limit_pct=5.0, count=47),
    dict(criterion="Prior default check", rule="No default in last 24 months", share_breaching_pct=2.4, limit_pct=2.0, count=15),
]

LOAN_BOOK_BUCKETS = [
    dict(bucket="Current (0-29 days)", share_pct=91.1, amount_m=583.0, count=41643),
    dict(bucket="30-59 days", share_pct=2.0, amount_m=12.8, count=914),
    dict(bucket="60-89 days", share_pct=1.6, amount_m=10.2, count=731),
    dict(bucket="90-179 days", share_pct=3.0, amount_m=19.2, count=1371),
    dict(bucket="180+ days", share_pct=2.3, amount_m=14.7, count=1050),
]


def write_csv(path, fieldnames, rows):
    with path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)


def main():
    if len(sys.argv) != 2:
        sys.exit("Usage: python3 generate_sample_data.py <output-folder>")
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

    write_csv(
        out_dir / "criteria.csv",
        ["criterion", "rule", "share_breaching_pct", "limit_pct", "count", "as_of"],
        [{**row, "as_of": AS_OF} for row in CRITERIA_BREACHES],
    )

    write_csv(
        out_dir / "buckets.csv",
        ["bucket", "share_pct", "amount_m", "count", "as_of"],
        [{**row, "as_of": AS_OF} for row in LOAN_BOOK_BUCKETS],
    )

    print(f"Wrote 9 sample-data CSVs to {out_dir}")


if __name__ == "__main__":
    main()
