# Runway Ledger

**Runway Ledger** is an interactive startup runway, burn-rate, hiring-plan, and SaaS unit-economics calculator built for founders. Adjust starting cash, planned fundraising injections, MRR growth, expansion, churn, gross margin, operating expenses, and month-by-month headcount hires to immediately inspect cash trajectory, exact zero-cash date, and sustainable operating break-even.

---

## Video Walkthrough

Watch the interactive walkthrough demonstrating scenario comparison, chart scrubbing, bridge-raise modeling, hiring schedule edits, the 2D growth-vs-churn sensitivity matrix, and monthly ledger filtering:

![Runway Ledger Interactive Walkthrough](docs/media/walkthrough.gif)

> **Full-resolution MP4:** [`docs/media/walkthrough.mp4`](docs/media/walkthrough.mp4)

### Walkthrough Chapters
1. **Projections & Runway Overview** — Hovering across the Cash Balance & Zero-Cash Runway chart, enabling a dashed comparison scenario, and toggling between stacked operating costs and the net burn curve.
2. **Stress Testing Cash & Churn** — Switching to the *High-Churn Stress Test* preset to trigger a Month 15 zero-cash warning, then modeling a `$750,000` planned bridge raise to rescue runway.
3. **Interactive Hiring Plan** — Adding a Senior Software Engineer via quick-add templates, adjusting start months with sliders, and checking fully-loaded payroll impact.
4. **Unit Economics & Sensitivity Matrix** — Reviewing LTV:CAC, CAC Payback, Year 1 Burn Multiple, 12-month NDR, and clicking a cell in the 2D Growth vs. Churn matrix to apply assumptions live.
5. **Month-by-Month Financial Ledger** — Filtering the 36-month P&L and cash-flow bridge between burning and cash-positive months and exporting to CSV.

---

## Screenshots

### 1. Projections Overview & Scenario Comparison
Compare any active model against a baseline or stress-test scenario (dashed gray curve) with live hover tooltips, lowest-cash valley tracking, and automatic **Break-Even** markers.

![Projections Overview and Scenario Comparison](docs/media/01-projections-overview.png)

### 2. Zero-Cash Date & Danger Zone Detection
When net burn outpaces cash reserves, Runway Ledger interpolates the fractional runway duration, pinpoints the **Zero-Cash Month**, and shades negative cash territory below `$0`.

![Zero-Cash Date and Danger Zone](docs/media/02-burn-and-zero-cash.png)

### 3. Monthly Burn Rate & Gross Profit Crossover
Inspect how fully-loaded payroll and fixed OpEx/marketing stack against climbing SaaS gross profit, or switch to the **Net Burn Curve** to isolate monthly cash burn vs. net surplus.

![Monthly Burn Rate and Gross Profit Crossover](docs/media/02b-burn-and-mrr-charts.png)

### 4. Planned Hiring Schedule by Month
Model existing team members and future hires by role, department, headcount quantity, annual salary, and start month (`M1–M36`), with instant pause checkboxes and payroll tax/benefits burden applied automatically.

![Planned Hiring Schedule by Month](docs/media/03-hiring-plan.png)

### 5. SaaS Unit Economics & 2D Sensitivity Matrix
Track key SaaS health benchmarks alongside an interactive 5×5 **Gross Growth vs. Monthly Churn** grid—click any cell to apply that growth/churn pair directly to your live model.

![SaaS Unit Economics and Sensitivity Matrix](docs/media/04-unit-economics.png)

### 6. Month-by-Month Financial Ledger
Audit every single month's headcount, new & expansion MRR, churn, gross profit, loaded payroll, OpEx, net cash flow, and ending cash balance, with instant status filtering and CSV export.

![Month-by-Month Financial Ledger](docs/media/05-monthly-ledger.png)

---

## What This App Can Do

### Real-Time Cash & Runway Simulation
- **Capital & Fundraising Modeling**: Configure starting cash balance and an optional planned equity or bridge raise (`Planned Raise / Bridge` amount + arrival month `M1–M36`).
- **24-Month & 36-Month Forecast Horizons**: Toggle display horizon between 24 and 36 months while a 120-month silent tail solver detects long-range break-even or zero-cash dates.
- **Exact Zero-Cash & Break-Even Detection**:
  - Interpolates fractional runway months (`startingCash / (startingCash - endingCash)`) to pinpoint the exact Zero-Cash Date.
  - Identifies sustainable **Operating Break-Even** (first month where `Gross Profit >= Total OpEx` and remains cash-positive through the forecast horizon).
  - Surfaces **Lowest Cash Valley** so founders know their minimum cash buffer before turning profitable.

### SaaS Revenue Bridge & Cost Modeling
- **Revenue Drivers**: Model `Starting MRR`, `Gross New MRR Growth % / mo`, `Monthly Expansion MRR %`, `Monthly Revenue Churn %`, and `Gross Margin %`.
- **Operating Expenses**: Combine `Base Fixed OpEx / mo` (hosting, software, legal, G&A), `Marketing & S&M Spend / mo`, and `Payroll Tax & Benefits Burden %`.
- **Interactive SVG Charts**:
  - **Cash Balance & Zero-Cash Runway** (with comparison overlay, raise annotations, zero-cash marker, and break-even marker).
  - **Monthly Burn Rate & Gross Profit Crossover** (toggleable between stacked `Costs vs. Gross Profit` and `Net Burn Curve`).
  - **MRR Trajectory & Headcount Scaling** (dual-axis MRR curve and step-line team headcount).

### Month-by-Month Hiring Plan
- Add custom roles or use one-click templates (`Senior Software Engineer`, `Account Executive`, `Product Designer`, `Product Manager`, `Customer Success Manager`).
- Slide any hire's start month forward or backward (`M1–M36`), adjust headcount `Qty` or base salary, or uncheck `Active` to test a hiring freeze without deleting the role.

### SaaS Unit Economics & Sensitivity Analysis
- **LTV : CAC Ratio**: `(ARPU × Gross Margin % × Avg Customer Lifetime) / CAC` (capped at 60 months when churn is `0%`).
- **CAC Payback Period**: `CAC / (ARPU × Gross Margin %)`.
- **Year 1 Burn Multiple**: `Year 1 Net Burn / Year 1 Net New ARR`.
- **12-Month Net Dollar Retention (NDR)**: Compounded `(1 + Expansion% - Churn%)^12`.
- **Year 1 Rule of 40 & Budget-Implied CAC**: Compares your target CAC assumption against actual modeled S&M spend per new customer.
- **Clickable 2D Sensitivity Matrix**: Displays Runway and Break-Even Month across `±4%` monthly growth and `±1.5%` monthly churn deltas.

### Scenarios, Snapshots & Export
- **4 Curated Founder Presets**: *Seed Baseline*, *Series A Blitzscale*, *Lean Default-Alive*, and *High-Churn Stress Test*.
- **Side-by-Side Comparison**: Overlay any preset or saved snapshot as a dashed comparison curve on the main Cash Runway chart.
- **Local Persistence**: Current inputs and custom named snapshots automatically persist in `localStorage`.
- **CSV Export**: Download the complete monthly financial ledger (`Month #`, `Date`, `HC`, `MRR` bridge, `Gross Profit`, `Payroll`, `OpEx`, `Net Burn`, `Ending Cash`) with one click.

---

## Financial Formulas Used

| Metric | Formula |
| :--- | :--- |
| **Ending MRR** | `max(0, Beginning MRR + New MRR + Expansion MRR - Churned MRR)` |
| **Gross Profit** | `Ending MRR × (Gross Margin % / 100)` |
| **Loaded Payroll** | `∑ (Active Headcount × (Annual Salary / 12) × (1 + Burden % / 100))` |
| **Net Burn** | `(Loaded Payroll + Fixed OpEx + Marketing Spend) - Gross Profit` |
| **Ending Cash** | `Starting Cash - Net Burn + Capital Injection` |
| **Customer LTV** | `ARPU × (Gross Margin % / 100) × (1 / Monthly Churn %)` *(60-mo cap at 0% churn)* |
| **CAC Payback** | `CAC / (ARPU × (Gross Margin % / 100))` |
| **Burn Multiple (Yr 1)** | `Year 1 Total Net Burn / Year 1 Net New ARR` |

---

## Tech Stack & Project Structure

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons, custom responsive SVG charts
- **Build & Tooling**: Vite 8, `tsc --noEmit`

```text
├── docs/media/                  # Screenshots and walkthrough video/GIF
├── src/
│   ├── components/
│   │   ├── Charts.tsx           # Interactive SVG Cash, Burn, and MRR/Headcount charts
│   │   ├── ControlsSidebar.tsx  # Paired numeric + slider modeling inputs
│   │   ├── HiringPlan.tsx       # Monthly hiring schedule editor & templates
│   │   ├── MonthlyLedger.tsx    # Filterable month-by-month P&L & cash table
│   │   └── UnitEconomicsPanel.tsx # SaaS unit economics & 2D sensitivity matrix
│   ├── lib/
│   │   ├── financialModel.ts    # Deterministic simulation engine, presets & CSV export
│   │   └── formatters.ts        # Currency, percentage & calendar formatters
│   ├── types/
│   │   └── model.ts             # TypeScript domain models
│   ├── App.tsx                  # Workspace layout, scenario toolbar & state persistence
│   └── index.css                # Tailwind v4 theme tokens & typography
├── index.html
└── package.json
```

---

## Local Development

```bash
# Install dependencies
npm install

# Start the development server on http://localhost:3000
npm run dev

# Type-check with TypeScript
npm run lint

# Build production bundle
npm run build
```
