# Decision log

Short entries for significant choices and why. Newest first.

## 2026-11-24 — Sample data generated fresh, not supplied

`sample-data/*.csv` and `tools/generate_sample_data.py` were listed in the brief's
"files in this handoff" (section 11) but were not actually provided alongside the
brief text. Generated them from the section 7 lending-pack table and the section 3
narrative (override rate climbing, PAR30 following a few months later) instead of
waiting on the original files. If the founder has a different original dataset,
swap it in — the generator is reproducible (`python3 tools/generate_sample_data.py <output-folder>`).

## 2026-11-24 — Hosting: Vercel, CI: GitHub Actions

Pairs naturally with Next.js (zero-config preview deploys per PR). GitHub Actions
runs lint/test/build on every push and PR. No production deploy is wired up yet —
that's a later milestone once there's something worth shipping.

## 2026-11-24 — Stack: Next.js + TypeScript + Supabase

Chosen over a Python/FastAPI + React split. Reasoning:
- One codebase for UI and API routes instead of two services to deploy and version.
- Supabase gives Postgres + auth + storage in one place, which M4 (accounts, roles,
  tenancy) will need anyway — avoids re-platforming later.
- Strong TypeScript charting libraries (Recharts, visx) fit the "calm, one axis per
  chart" visual principles in section 2.
- Google OAuth (Sheets, read-only scope) is well-documented against Next.js API
  routes.

Supabase itself is not wired up yet (M0 is just repo/tests/CI/decision log) — this
entry records the choice so M1 doesn't need to re-litigate it.
