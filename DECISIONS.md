# Decision log

Short entries for significant choices and why. Newest first.

## 2026-11-24 — M4 accounts are unverified without a real Supabase project + Google OAuth client

Everything below is built and type-checks, and the no-accounts-configured
path (local dev, today's sample-data CEO overview) was re-verified in the
browser after the change — but the actual sign-in flow has not been run
against a live Google consent screen, because that needs a real Supabase
project and a real Google Cloud OAuth client, which only the founder/user can
create. To finish wiring it up:
1. Create a Supabase project; run `supabase/migrations/0001_accounts.sql`
   against it (SQL editor, or `supabase db push`).
2. In Google Cloud Console, create an OAuth 2.0 client (Web application).
   Add Supabase's callback URL (shown on its Google provider settings page)
   as an authorized redirect URI, and enable the Google Sheets API.
3. In the Supabase dashboard, enable the Google provider with that client's
   id/secret.
4. Fill in `.env.local` from `.env.example`: the three `SUPABASE_*` values,
   and — this is the part that's easy to miss — the *same* Google client
   id/secret again as `GOOGLE_OAUTH_CLIENT_ID`/`GOOGLE_OAUTH_CLIENT_SECRET`.
   Supabase holds its own copy to run the sign-in redirect; the app needs
   its own copy too, to refresh the stored token later without the user
   present (`lib/google-oauth.ts`). Generate `ENCRYPTION_KEY` with the
   command in `.env.example`.
Found and fixed one real bug while testing what *could* be tested without
those credentials: `/login`'s sign-in button threw an uncaught exception
(stuck on "Redirecting…" forever) when Supabase wasn't configured, because
the client constructor throws synchronously, outside the code that was
checking for an error. Now wrapped in try/catch and surfaces the message.

## 2026-11-24 — "Staff" gets the same area-scoped data as a department head, not individual targets

Section 1 wants staff to see "their own targets," but section 5's data shape
has no per-person row — only area/metric rows with a role name in `owner`
(e.g. "Head of Risk"), not an individual staff member. Building real
per-person targets now would mean inventing a data shape the brief doesn't
define. Instead, `lib/roles.ts` scopes both `department_head` and `staff` to
their assigned `area_ids`; they differ only in rendering — a department head
gets the full scoped overview (headline, attention list, charts), while
`StaffView` drops all of that and shows just their area's tiles, so it reads
as "here's your area" rather than a cut-down company dashboard. Revisit if
the sheet shape ever grows a genuine per-staff tab.

## 2026-11-24 — No invite UI yet; adding a teammate means an admin DB insert

Section 8 M4 asks for "isolated tenants, roles per area, staff view" but not
an invite flow, and building one (email invites, pending-member state, a
management UI) is a reasonably large feature on its own. For now: the first
person to sign in to a fresh Google account becomes CEO of a new
organization (`lib/auth.ts`'s `bootstrapOrganizationForNewUser`); adding a
department head or staff member means inserting a row into `memberships`
directly (Supabase's table editor or SQL) with their `user_id` (they must
sign in once first, so `auth.users` has a row for them), `org_id`, `role`,
and `area_ids`. Worth a real invite flow once there's more than one company
using this.

## 2026-11-24 — M3 ships email only; WhatsApp stays an open question

Section 9 explicitly says to ask the founder before assuming WhatsApp vs.
email, and section 10 itself lists "email, and WhatsApp if feasible" — email
first. M3 builds the weekly digest and critical-alert content as email only.
Chose Resend to send it: a lightweight SDK, generous free tier, and it's the
standard choice for a Next.js/Vercel app (confirmed with the user, who also
could have named SendGrid or Postmark). `RESEND_API_KEY` / `ALERT_FROM_EMAIL`
/ `ALERT_RECIPIENTS` (see `.env.example`) configure it; unset, the cron route
still runs and logs instead of sending, same fallback spirit as sample data.

## 2026-11-24 — "Just went critical" is approximated from current/previous, not a metric store

Section 4's "metric store" (values kept by month, so trends survive a
customer editing their sheet) doesn't exist yet — M1/M2 only ever read the
sheet's current state. Building real edge-triggered alerts (fire once, when
a metric first crosses into critical) needs that store to remember what was
already alerted on. Rather than build the store now just for this, or ship a
naive version that re-sends the same alert on every run, `lib/alerts.ts`
derives "newly critical" from the scorecard's own `current`/`previous` pair:
a metric counts as newly critical if the current value is critical and the
previous value (run back through the same status rule) wasn't. That's
accurate as long as the digest runs at most once between sheet updates
(weekly, matching the actual cadence) — it will under- or over-fire if the
digest runs more often than the sheet is updated, or less often than a
metric could cross the line and come back. Revisit once the metric store
exists and can track last-alerted-at per metric properly.

## 2026-11-24 — Charts are hand-rolled SVG, not Recharts

M0's decision log guessed at Recharts/visx. For M2 the dataviz skill's method
(one hue, thin 2px lines, a dashed target reference line, a crosshair tooltip,
a table-view twin) was simple enough to build directly as SVG + a small amount
of React state, and it keeps the status/chart colors on the exact validated
palette (`references/palette.md`: good `#0ca30c`, warning `#fab219`, critical
`#d03b3b`) without fighting a library's own theming. Revisit if later charts
need real axes/zoom/pan that are cheaper via a library.

## 2026-11-24 — Sheet columns are mapped by header name, not position

M1 read the scorecard tab by a fixed column range (A:J). M2 needed the same
for six more tabs, so `lib/sheets.ts` now reads each tab's own header row and
maps columns by name (`lib/sample-data.ts` already did this via `csv-parse`'s
`columns: true`). This is the actual "column mapping" section 4 asks for: a
customer can reorder columns without breaking the read. Renamed columns or a
genuinely missing one still surface as a validation error, not a silent
misread.

## 2026-11-24 — Exceptions-first charting: only non-ok metrics get a chart

Per principle 1 and section 3 ("one or two charts" per area), each area shows
a trend chart only for its critical/on-watch metrics, worst gap first, capped
at two. An area with everything on track shows its tiles and no chart. This
also keeps each area card's size roughly bounded regardless of how many
metrics a future pack adds to an area.

## 2026-11-24 — M1 reads the sheet via a service account, not OAuth

Section 10 requires a read-only Google scope; section 8 schedules per-user OAuth
sign-in as M4 (accounts, tenancy). For a single customer with no sign-up yet,
a Google service account that the founder shares their sheet with (Viewer)
gets a working connector now without building the OAuth consent flow early.
`GOOGLE_SERVICE_ACCOUNT_EMAIL` / `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` /
`GOOGLE_SHEET_ID` (see `.env.example`) switch the app from `sample-data/` to
the real sheet; unset, it falls back to sample data so the overview always
renders something, clearly labelled as sample. This connector hasn't been
run against a real sheet yet — needs a live Google Sheet and service account
to verify against once the founder has one ready.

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
