# Decision log

Short entries for significant choices and why. Newest first.

## 2026-12-02 — Visual redesign: real typography, cards, and a branded shell

The founder's feedback on the working prototype was blunt: the UI looked
unfinished. M0–M5 focused entirely on the status engine, pack architecture,
and accounts — visual design was never a pass of its own, so every screen was
still unstyled HTML defaults (Arial, a default h1, flat borders) even though
the Geist font was already loaded in `layout.tsx` and never applied.

Added a small token system to `globals.css` (surfaces, border radius, two
shadow levels, a brand color) on top of — not replacing — the dataviz skill's
validated chart/status palette, which stays untouched: status colors, series
color, line weight, and spacer rules are unchanged, since those were already
chosen against the contrast/colorblind-safety checks in that skill. Applied
the new tokens as a card system (stat tiles, area cards, the login/settings
forms) with a sticky branded header, modernized tables (uppercase muted
headers, row hover, rounded container), and a proper Google-style sign-in
button with icon. Status is still never color-alone: tiles/chips keep their
✕ ● ✓ glyphs and text labels alongside the new colored top-border accent.

`AccountHeader` moved from a bar squeezed inside the narrow content column to
a full-width sticky header, which meant restructuring `page.tsx` and
`settings/sheet/page.tsx` to render it as a sibling of `<main>` rather than a
child — purely a layout change, no data/logic touched. Verified with the full
test suite (51/51), a clean `next build`, and a live walkthrough of the
dashboard, login, and settings screens in the browser.

## 2026-12-02 — Production build failed on Vercel: `/` and `/settings/sheet` need `instant = false`

First real deploy attempt failed in `next build` with a prerender error on `/`.
Both pages read the session cookie (`getCurrentMembership`) at the top level
to scope the dashboard per org/role — a request-time read, which Next.js 16's
Cache Components (enabled in `next.config.ts`) can't fold into a static
shell. Every render of these two routes is genuinely per-user, so there's no
static shell worth producing; added `export const instant = false` to both
(the documented migration path for an existing dynamic route) rather than
restructuring them around `Suspense`/`use cache: private`, which buys instant
navigation for content that was never going to be static anyway. Confirmed
with a clean local `next build` (both routes now listed dynamic, `ƒ`) and the
full test suite (51/51) before redeploying.

## 2026-11-24 — M5: the lending pack moved to YAML; a second pack (retail) proves it

Section 8's own test for this milestone is strict: add a second, very
different sector "with no engine changes. If the engine needs rewriting, the
architecture is wrong." Before this, the lending pack was already pulled out
of inline JSX into `lib/packs/lending.ts` (M2's decision), but two things
were still hardcoded in the engine, not pack config:
- `lib/data.ts` imported that one TS file directly, so a second pack meant
  editing data.ts.
- `lib/criteria.ts` and `lib/buckets.ts` were lending-specific readers
  (`share_breaching_pct`, `limit_pct`, loan buckets by name) wired into
  `page.tsx` by literal checks for `area.id === "risk_acceptance"` and
  `"portfolio_strength"`. A pack with no credit risk has no use for either.

Fixed both. Packs are now YAML files under `packs/<id>.yaml`
(`lib/packs/types.ts` is the schema, `lib/packs/load.ts` reads and caches
one), each listing its areas, metrics, which feed tab backs each area, and
zero or more generic "extra tables" (`ranked_bars` or `status_table` — the
two section-4 chart-menu types section 7's examples use). `lib/extra-tables.ts`
replaces criteria.ts/buckets.ts with two generic readers driven entirely by
the pack's own column names and status rule — neither file knows what
"par30" or "criterion" means. `lib/data.ts` iterates `pack.areas` instead of
a fixed list, and the organizations table gained a `pack_id` column
(`0002_pack_id.sql`, default `'lending'`) so each org's pack is real
per-tenant state, not a global default. `lib/insights.ts` adds section 4's
"known relationships" as a genuinely pack-driven feature, surfaced on the
overview when a watched metric needs attention.

To prove it, `packs/retail.yaml` + `sample-data/retail/` (via
`tools/generate_retail_sample_data.py`) add a retail-shop pack — different
areas (Sales, Inventory, Staffing, Customer experience), different metrics,
a new unit (`days`, which did need one line added to
`lib/format.ts`'s formatter — a value-formatting detail, not engine logic),
and its own `ranked_bars` table ("Top return reasons") reusing the exact
`RankedBarChart` component built for lending's loan-aging chart. Verified
both packs end-to-end in the browser (switched via the `ACTIVE_PACK` env var
in local dev); no changes were needed to `status.ts`, `scorecard.ts`,
`feed.ts`, `extra-tables.ts`, or `page.tsx` to add retail — only new config
and sample data, which is the actual M5 pass/fail test.

Also moved `sample-data/*.csv` to `sample-data/lending/*.csv` (and
`tools/generate_sample_data.py` now takes `sample-data/lending` as its
output folder, same CLI as before) — necessary once a second pack needed
its own sample files; `PRODUCT_BRIEF.md` section 11 describes the original
flat layout from the initial handoff and wasn't edited, since this decision
log is where layout evolution belongs.

While building this, caught and fixed a real bug: `lib/format.ts` is
imported by client components (`TrendChart`, `RankedBarChart`) for value
formatting, and it briefly imported label lookups from the same file as
`loadPack` (which reads the filesystem) — Turbopack correctly refused to
bundle `fs` for the browser. Split into `lib/packs/lookup.ts` (pure label
lookups, safe for client code) and `lib/packs/load.ts` (the fs-reading
loader, server-only).

## 2026-11-24 — M4 accounts are unverified without a real Supabase project + Google OAuth client

**Update 2026-12-02: verified live.** Real Supabase project + Google OAuth
client created, both migrations applied, and the sign-in flow run end to end
in the browser against the real Google consent screen —
`staqfinancials@gmail.com` signed in, `bootstrapOrganizationForNewUser`
created its org, and the CEO overview rendered (sample data, since no sheet
is connected yet). One snag along the way: the Google OAuth consent screen
starts in "Testing" mode, which rejects sign-in with `Error 403:
access_denied` for any account not added as a test user — fixed by adding
the account under Test users in the Cloud Console. Worth remembering if a
second person needs to sign in before the consent screen is published.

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
