# Product brief: executive dashboards for small and mid-sized businesses

Working name: TBD. Read this whole file before writing code. It is the starting context for a new project. Rename it to `CLAUDE.md` if you want Claude Code to load it automatically every session.

## 1. What we are building

A product that lets a CEO, and the people who report to them, see what is going well, what is going wrong and what needs adjusting, as it happens. The data comes from the spreadsheets the business already runs on (Google Sheets first, Excel second).

Who it is for: small and mid-sized businesses. The founder is about to become a CEO of a finance and lending business and is the first customer. Lending is the first sector. The product is meant to expand to other sectors through "sector packs" (section 4).

The people who use it:
- **CEO:** the whole company at a glance, plus the outside forces working for and against the business (headwinds and tailwinds).
- **COO, CTO, CFO, department heads:** their own area, with drill-down.
- **Staff:** their own targets, so the dashboard reads as alignment, not surveillance.

## 2. Principles

1. **Exceptions first.** Do not show 40 green tiles. Lead with the few things that need a human. Everything else is one click away.
2. **Sheet-native.** Customers should not need IT or a data team. They connect a sheet and see value the same day.
3. **Opinionated by sector.** The value is knowing what a good number looks like in this industry. Generic charting is already free elsewhere (Looker Studio, Power BI).
4. **Trust before beauty.** One wrong number loses the CEO for good. Every number should show where it came from, and bad or missing data must be flagged, never silently drawn.
5. **Status is never colour alone.** Always an icon and a word as well (Critical, On watch, On track).
6. **Calm.** One axis per chart, thin marks, targets drawn as reference lines, a tooltip on every chart, a table view for accessibility.

## 3. What already exists (prototype)

A throwaway prototype was built in a hosted dashboard page, using made-up data. It is not code to reuse. It is a reference for behaviour and layout. Its logic is captured here, and the data is in `sample-data/`.

What the prototype shows:
- **Overview:** a headline sentence ("2 metrics are critical and 7 are on watch. Furthest from target: PAR30 at 8.9%, limit 7.0%"), three counts (Critical, On watch, On track), a "Needs your attention" table (worst first, with target, change vs last month and owner), and six area cards that jump to sections.
- **Six area sections:** a one-line takeaway, three metric tiles (value, change vs last month, target or limit, status chip) and one or two charts. The risk section adds a table of which acceptance criteria are being breached. The portfolio section adds a chart of loans by days overdue.
- **The story baked into the sample data:** the policy override rate (loans approved outside the rules) climbed for months, and PAR30 followed it up. Surfacing links like this is what the product is for.

## 4. Architecture: core plus sector packs

### Core (the same for every customer)
- **Connectors:** Google Sheets first, read-only, via OAuth. Excel later via OneDrive or SharePoint (Microsoft Graph). A file sitting on someone's laptop cannot be read live.
- **Mapping and validation:** match the customer's tabs and columns to a pack's expected fields. Catch text in number cells, merged cells, renamed tabs and missing months. Show clear errors.
- **Metric store:** keep metric values by month (and later by day or week) so trends and history survive a customer editing their sheet.
- **Status engine:** turns value, target, direction and tolerance into a status (section 6).
- **Views:** CEO overview, area view, metric drill-down, role views, and a staff view.
- **Alerts and digests:** a weekly summary and "something just went critical" messages by email, and WhatsApp if feasible.
- **Accounts and tenancy:** each company's data is isolated. Roles control who sees which area.

### Sector pack (what changes per industry)
A pack is configuration, not code. It holds the areas, the metrics, their definitions, a sheet template to copy, default tolerances, chart choices and a few known relationships between metrics.

Sketch of a pack file (format is a suggestion):

```yaml
pack: lending
version: 0.1
areas:
  - id: portfolio
    name: Portfolio strength
    owner_role: Head of Collections
    metrics:
      - id: par30
        name: PAR30
        unit: percent
        direction: lower_is_better
        tolerance_pct: 10
        definition: Share of the loan book more than 30 days overdue.
        source: { tab: portfolio, column: par30_pct }
        chart: line_with_limit
insights:
  - id: overrides_lead_arrears
    watch: [policy_override_rate, par30]
    message: Rising overrides often show up as rising arrears a few months later.
```

Chart menu (v1): line, multi-line (same units only), columns against a monthly target, columns with a single reference line, ranked horizontal bars, and a table with status chips. Never put two scales on one chart.

## 5. Data shapes

Every pack expects two kinds of sheet tab:
- **Scorecard tab:** one row per metric: `area, metric, unit, current, previous, target, direction, tolerance_pct, owner, as_of`.
- **Feed tabs:** one per area, one row per month, fixed column headers. `month` is `YYYY-MM`.

Customers should be given a template with fixed feed tabs and asked to keep to it. Reading messy free-form sheets is a trap. See `sample-data/` for all nine example files.

## 6. Status rules (exact)

For each metric, with `tolerance = tolerance_pct / 100`:

```
if direction == higher_is_better:
    on_track = current >= target
    on_watch = current >= target * (1 - tolerance)
else:  # lower_is_better
    on_track = current <= target
    on_watch = current <= target * (1 + tolerance)

status = on_track ? "ok" : on_watch ? "warn" : "critical"
change = current - previous
improving = (change > 0) if higher_is_better else (change < 0)
gap_pct = (target - current)/target*100 if higher_is_better else (current - target)/target*100
```

Sort the attention list by status (critical first), then by gap_pct descending. Write unit tests for this first. Cover equal-to-target, exactly-on-tolerance, zero change, and a target of zero.

## 7. Lending pack, version 0.1

All targets and tolerances below are invented for the sample. The founder knows this sector and should correct them. Currency is a placeholder: amounts are in millions of the customer's currency.

| Area | Metric | Unit | Better when | Sample target | Tolerance | Definition |
|---|---|---|---|---|---|---|
| Sales | Disbursements | m | higher | 450 | 5% | Loans paid out in the month |
| Sales | Application-to-disbursement conversion | % | higher | 40 | 5% | Applications that become new customers |
| Sales | New customers | count | higher | 1,250 | 5% | Customers receiving a first loan |
| Finance | Revenue | m | higher | 85 | 5% | Interest plus fees earned |
| Finance | Cost-to-income ratio | % | lower | 55 | 10% | Running cost as a share of revenue |
| Finance | Liquidity buffer | months | higher | 3.0 | 10% | Months of running cost covered by cash |
| Customer experience | Customer satisfaction | % | higher | 85 | 5% | Share rating their experience positive |
| Customer experience | Net promoter score | pts | higher | 45 | 10% | Would recommend minus would not |
| Customer experience | Complaint resolution time | hrs | lower | 48 | 10% | Average hours to resolve a complaint |
| Social media | Engagement rate | % | higher | 4.0 | 10% | Interactions as a share of reach |
| Social media | Leads from social | count | higher | 550 | 10% | Enquiries traced to social channels |
| Social media | Positive sentiment | % | higher | 70 | 5% | Share of mentions that are positive |
| Risk acceptance | Applications meeting all criteria | % | higher | 90 | 5% | Applicants who pass every acceptance rule |
| Risk acceptance | Policy override rate | % | lower | 5.0 | 10% | Approved loans that broke at least one criterion |
| Risk acceptance | Approved files with incomplete KYC | % | lower | 2.0 | 10% | Approvals missing required ID checks |
| Portfolio strength | PAR30 | % | lower | 7.0 | 10% | Loan book more than 30 days overdue |
| Portfolio strength | NPL ratio | % | lower | 4.0 | 10% | Loan book more than 90 days overdue |
| Portfolio strength | Collection efficiency | % | higher | 96 | 5% | Collected as a share of amount due |

Extra tables: acceptance criteria breaches (criterion, rule, share of approved loans breaching, limit, count) and loan book by days late.

Relationships worth surfacing in v1 (static messages in the pack; computed later):
- Policy override rate rising, then PAR30 and NPL rising a few months later.
- Disbursements pushed up while criteria compliance falls (growth bought with risk).
- Collection efficiency falling, then PAR30 rising.
- Complaint resolution time rising alongside falling satisfaction.

Headwinds and tailwinds (external factors such as interest rates, currency moves, regulation, competitor activity) are a stated goal for the CEO view but are not designed yet. Treat them as a separate later milestone and discuss with the founder first.

## 8. Milestones

1. **M0, setup:** repo, test runner, CI, a decision log file. Propose a stack and ask before committing to it.
2. **M1, one real sheet:** read one Google Sheet in the section 5 shape and render the CEO overview and attention list. Single customer, no sign-up yet. Status engine fully tested.
3. **M2, validation and trends:** column mapping, clear data errors, monthly charts, tooltips, table views.
4. **M3, alerts:** weekly digest and "just went critical" messages.
5. **M4, accounts:** sign-in, Google OAuth with read-only scope, isolated tenants, roles per area, staff view.
6. **M5, prove the packs:** move the lending pack fully into config, then add a second pack for a very different sector (a retail shop or a clinic) with no engine changes. If the engine needs rewriting, the architecture is wrong. Fix it before adding more packs.

## 9. Open decisions (ask the founder, do not assume)

- Stack and hosting, and where the first customers are located.
- Currency, number formats, languages and any local regulatory reporting needs.
- Pricing model and who pays: the company, or per seat.
- Which sector pack comes second.
- WhatsApp versus email as the main alert channel.

## 10. Rules for the build

- **Privacy:** the product works on aggregated business metrics only. Never ingest borrower names, phone numbers or loan-level records.
- **Security:** read-only Google scope (`spreadsheets.readonly`). Encrypt stored tokens. No secrets in the repo.
- **Sample data only:** never present sample or invented numbers as real. Label them.
- **Tests first for the status engine and the sheet validator.** Everything else can follow.
- **Accessibility:** status uses icon plus word, charts have text alternatives, keyboard works.
- **Keep a decision log:** short entries for every significant choice and why.
- **Non-goals for v1:** forecasting, AI-written commentary, custom chart builders, mobile apps. Revisit after M3.

## 11. Files in this handoff

- `PRODUCT_BRIEF.md`: this file.
- `sample-data/`: `scorecard.csv`, `sales.csv`, `finance.csv`, `cx.csv`, `social.csv`, `risk.csv`, `criteria.csv`, `portfolio.csv`, `buckets.csv`. Twelve months (Nov 2025 to Oct 2026), all invented.
- `tools/generate_sample_data.py`: script that regenerates the sample data. Usage: `python3 generate_sample_data.py <output-folder>`.
