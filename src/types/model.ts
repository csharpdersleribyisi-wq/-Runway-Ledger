export type Department = 'Engineering' | 'Product & Design' | 'Go-to-Market' | 'Operations';

export type HireTriggerType = 'month' | 'mrr';

export interface PlannedHire {
  id: string;
  role: string;
  department: Department;
  annualSalary: number;
  count: number;
  startMonth: number; // 1-indexed relative to model start
  triggerType?: HireTriggerType; // 'month' (default) or 'mrr' milestone
  mrrTriggerThreshold?: number; // MRR ($) required before this hire starts
  enabled: boolean;
  monthlyNewMrrQuota?: number; // Optional new MRR generated per person at full ramp
}

export type CashEventType = 'raise' | 'safe' | 'debt' | 'inflow' | 'outflow';

export interface CashEvent {
  id: string;
  label: string;
  type: CashEventType;
  amount: number;
  month: number; // 1-indexed
  enabled: boolean;
  preMoneyValuation?: number; // Optional pre-money valuation ($) for priced equity raises
  esopPoolTargetPct?: number; // Post-round target ESOP pool % for priced equity raises
  valuationCap?: number; // Post-money valuation cap ($) for SAFE notes
  safeDiscountPct?: number; // Discount % for SAFE conversion at next priced round
  interestRatePct?: number; // Annual interest rate (%) for venture debt
  termMonths?: number; // Total repayment term in months for venture debt
  interestOnlyMonths?: number; // Interest-only months before principal amortization
}

export interface MonthOverride {
  isActual?: boolean;
  endingMrr?: number;
  totalOpex?: number;
  endingCash?: number;
  note?: string;
}

export interface MonthlyCloseChecklistItem {
  id: string;
  label: string;
  completed: boolean;
}

export interface MonthlyCloseState {
  closeMonthIndex: number;
  checklist: MonthlyCloseChecklistItem[];
  lastClosedAt?: string;
}

export interface BoardStressConfig {
  downsideGrowthDeltaPct: number;
  downsideChurnDeltaPct: number;
  upsideGrowthDeltaPct: number;
  upsideChurnDeltaPct: number;
}

export interface ModelInputs {
  scenarioName: string;
  startYear: number;
  startMonth: number; // 1..12
  horizonMonths: 24 | 36 | 48 | 60;
  startingCash: number;
  startingFounderOwnershipPct: number; // Founder ownership % at model start
  startingEsopPoolPct: number; // Starting unallocated + allocated ESOP option pool %
  startingMrr: number;
  arpu: number;
  mrrGrowthRatePct: number; // Organic / baseline gross new MRR % per month
  annualGrowthDecayPct: number; // Annual percentage point taper on organic growth rate
  expansionRatePct: number; // Existing customer expansion % per month
  monthlyChurnPct: number; // Revenue churn % per month
  segmentedRevenueEnabled: boolean; // Split Self-Serve vs Enterprise revenue tiers
  enterpriseSharePct: number; // % of revenue/GTM mix in Enterprise tier
  enterpriseArpu: number; // Monthly ARPU ($) for Enterprise customers
  enterpriseChurnPct: number; // Monthly churn (%) for Enterprise tier
  enterpriseSalesCycleMonths: number; // Sales cycle lag (months) before Enterprise MRR bills
  grossMarginPct: number; // %
  annualPrepaySharePct: number; // % of customers paying 12 months upfront annually
  annualDiscountPct: number; // % discount offered on annual upfront contracts
  baseMonthlyOpex: number; // Non-payroll fixed costs (infra, SaaS, legal)
  variableOpexPerHead: number; // Per-employee monthly seats/tooling/laptops
  monthlyMarketingSpend: number; // Minimum monthly S&M floor ($)
  marketingPctOfMrr: number; // Dynamic S&M scaling as % of beginning MRR (0 = flat floor only)
  hiringCashFloorEnabled: boolean; // Freeze unstarted hires when cash falls below floor
  hiringCashFloor: number; // Minimum cash balance required to onboard new hires ($)
  payrollBurdenPct: number; // Taxes & benefits % on top of base salary
  annualSalaryRaisePct: number; // Annual merit/COLA salary raise % applied every 12 months
  salesCommissionPct: number; // Variable sales commission % paid on new ARR booked
  cac: number; // Assumed Customer Acquisition Cost ($)
  gtmLinkEnabled: boolean; // Link marketing spend & GTM quota hires to New MRR
  gtmRampMonths: number; // Months for a new GTM hire to reach 100% quota
  usageBillingEnabled: boolean; // Enable metered usage-based billing / overage revenue
  usageShareOfMrrPct: number; // % of recurring MRR driven by metered consumption
  usageGrowthRatePct: number; // Monthly growth rate (%) of usage-based overage
  dsoDays: number; // Days Sales Outstanding for invoice collections (e.g. 30 days)
  delinquencyRatePct: number; // Uncollectible invoice / bad debt loss rate (%)
  dpoDays: number; // Days Payable Outstanding for vendor OpEx payment lag (e.g. 20 days)
  boardStress: BoardStressConfig;
  cashEvents: CashEvent[];
  monthOverrides: Record<number, MonthOverride>;
  monthlyCloseState?: MonthlyCloseState;
  hires: PlannedHire[];
  // Legacy optional fields kept only for migration from v1 snapshots
  plannedRaiseAmount?: number;
  plannedRaiseMonth?: number;
}

export interface MonthlyProjection {
  monthIndex: number; // 1-indexed
  dateLabel: string; // e.g. "Jan 2027"
  shortDateLabel: string; // e.g. "Jan '27"
  startingCash: number;
  endingCash: number;
  baselineEndingCash: number; // Formula cash without manual actuals/overrides
  beginningMrr: number;
  organicNewMrr: number;
  gtmPaidNewMrr: number;
  gtmHireNewMrr: number;
  newMrr: number;
  expansionMrr: number;
  churnedMrr: number;
  netNewMrr: number;
  endingMrr: number;
  usageMrr: number; // Metered usage / consumption overage MRR this month
  selfServeEndingMrr: number;
  enterpriseEndingMrr: number;
  baselineEndingMrr: number;
  arr: number;
  cashCollected: number; // Actual cash collected (reflecting annual prepay vs monthly billing)
  workingCapitalBoost: number; // cashCollected - endingMrr
  accountsReceivable: number; // Ending AR from DSO collection lag
  accountsPayable: number; // Ending AP from vendor DPO payment lag
  deferredRevenue: number; // Ending unearned prepaid revenue from annual upfront contracts
  badDebtExpense: number; // Monthly invoice delinquency loss
  magicNumber: number | null; // Net New ARR booked annualized / Trailing Quarter S&M spend
  arrPerEmployee: number; // Run-rate ARR / active headcount
  grossProfit: number;
  cogs: number;
  activeHeadcount: number;
  payrollCost: number;
  salaryRaiseCostDelta: number; // Incremental payroll above Year-1 base salaries due to annual raises
  departmentPayroll: Record<Department, number>;
  frozenHiresCount: number;
  fixedOpex: number;
  variableOpex: number;
  marketingSpend: number;
  salesCommissionCost: number; // Variable commission expense on new ARR booked this month
  totalOpex: number;
  baselineTotalOpex: number; // Formula OpEx without manual actuals/overrides
  totalExpenses: number; // cogs + totalOpex
  netBurn: number; // Operating net burn: totalOpex - grossProfit
  netCashBurn: number; // Cash-basis net burn after annual prepay timing
  capitalInjection: number; // Net of raises, SAFEs, debt drawdowns, inflows, and one-off outflows
  debtService: number; // Total monthly venture debt payment (principal + interest)
  debtPrincipalPaid: number;
  debtInterestPaid: number;
  endingDebtBalance: number; // Remaining venture debt principal at end of month
  roundDilutionPct: number; // Dilution % from priced equity raises + converted SAFEs + ESOP top-up this month
  founderOwnershipPct: number; // Cumulative founder ownership % at end of month
  esopPoolPct: number; // Cumulative ESOP option pool % at end of month
  investorOwnershipPct: number; // Cumulative investor ownership % at end of month
  unconvertedSafeAmount: number; // Outstanding SAFE principal awaiting a priced round
  eventsThisMonth: CashEvent[];
  netCashFlow: number; // -netCashBurn + capitalInjection - debtService
  isBreakEven: boolean;
  isZeroCash: boolean;
  isActual: boolean;
  hasOverride: boolean;
  override?: MonthOverride;
  customersEstimate: number;
}

export interface UnitEconomics {
  ltv: number;
  ltvIsCapped: boolean;
  cac: number;
  ltvCacRatio: number;
  cacPaybackMonths: number;
  avgLifetimeMonths: number;
  netMonthlyGrowthPct: number;
  netDollarRetention12mPct: number;
  burnMultipleYear1: number | null;
  ruleOf40Year1Pct: number;
  magicNumberYear1: number | null;
  arrPerEmployeeYear1: number;
  impliedBlendedCac: number | null;
  startingCustomers: number;
  horizonEndCustomers: number;
}

export interface ModelSummary {
  months: MonthlyProjection[];
  runwayMonths: number | null; // null if cash-flow positive / > 120 mo
  runwayStatus: 'default-alive' | 'warning' | 'critical' | 'long-runway';
  zeroCashMonthIndex: number | null;
  zeroCashDateLabel: string | null;
  breakEvenMonthIndex: number | null;
  breakEvenDateLabel: string | null;
  month1NetBurn: number;
  peakNetBurn: number;
  peakBurnMonthLabel: string;
  lowestCash: number;
  lowestCashMonthLabel: string;
  endingCashAtHorizon: number;
  endingMrrAtHorizon: number;
  endingArrAtHorizon: number;
  endingHeadcountAtHorizon: number;
  endingFounderOwnershipPct: number;
  endingEsopPoolPct: number;
  endingInvestorOwnershipPct: number;
  totalInvestorPreferenceAmount: number;
  totalDilutionPct: number;
  unconvertedSafeAtHorizon: number;
  estimatedSafeOverhangDilutionPct: number;
  endingDebtAtHorizon: number;
  totalDebtServiceAtHorizon: number;
  totalCapitalRaised: number;
  blendedArpu: number;
  blendedMonthlyChurnPct: number;
  selfServeMrrAtHorizon: number;
  enterpriseMrrAtHorizon: number;
  resolvedHireStartMonths: Record<string, number | null>;
  frozenHireIds: string[];
  delayedHireIds: string[];
  actualsLastMonthIndex: number | null;
  cashVarianceVsPlan: number | null;
  mrrVarianceVsPlan: number | null;
  opexVarianceVsPlan: number | null;
  totalSalesCommissionsAtHorizon: number;
  unitEconomics: UnitEconomics;
}

export interface RollingReforecastResult {
  closedMonthsCount: number;
  lastClosedMonthIndex: number | null;
  trailingImpliedOrganicGrowthPct: number | null;
  trailingOpexRatio: number | null;
  recommendedGrowthPct: number;
  recommendedBaseOpex: number;
  recommendedMarketingFloor: number;
  originalPlanRunwayMonths: number | null;
  originalPlanEndingArr: number;
  originalPlanEndingCash: number;
  reforecastRunwayMonths: number | null;
  reforecastBreakEvenMonth: number | null;
  reforecastEndingArr: number;
  reforecastEndingCash: number;
}

export interface ExitWaterfallRow {
  exitValuation: number;
  debtPayoff: number;
  equityProceeds: number;
  investorPreferenceUsed: boolean;
  foundersPayout: number;
  esopPayout: number;
  investorsPayout: number;
  founderShareOfProceedsPct: number;
}

export interface MonteCarloMonthBand {
  monthIndex: number;
  dateLabel: string;
  shortDateLabel: string;
  p10Cash: number;
  p25Cash: number;
  p50Cash: number;
  p75Cash: number;
  p90Cash: number;
  p10Mrr: number;
  p50Mrr: number;
  p90Mrr: number;
  survivalRatePct: number; // % of trials with cash > 0 in month m
}

export interface MonteCarloResult {
  trials: number;
  growthStdDevPct: number;
  churnStdDevPct: number;
  survivalProbabilityPct: number; // % of trials surviving entire horizon with cash > 0
  defaultAliveProbabilityPct: number; // % of trials surviving AND reaching break-even in horizon
  p10RunwayMonths: number | null;
  p50RunwayMonths: number | null;
  p90RunwayMonths: number | null;
  p10EndingCash: number;
  p50EndingCash: number;
  p90EndingCash: number;
  p10EndingArr: number;
  p50EndingArr: number;
  p90EndingArr: number;
  bands: MonteCarloMonthBand[];
}

export interface DefaultAliveSolverResult {
  isAlreadyDefaultAlive: boolean;
  growthNeededPct: number | null; // Target mrrGrowthRatePct
  growthDeltaPct: number | null;
  churnNeededPct: number | null; // Target monthlyChurnPct
  churnDeltaPct: number | null;
  opexCutNeededPct: number | null; // % reduction across baseOpex, variableOpex, marketingSpend
  opexMonthlySavings: number | null;
  bridgeCashNeeded: number | null; // Minimum additional cash at M2 to bridge to break-even
}

export interface ScenarioPreset {
  id: string;
  name: string;
  summary: string;
  inputs: ModelInputs;
}

export interface SavedScenario {
  id: string;
  name: string;
  savedAt: string;
  inputs: ModelInputs;
}

export interface PeriodPnlRow {
  key: string;
  label: string; // e.g. "Year 1 (2027)" or "Q1 2027"
  periodIndex: number; // 1-indexed
  monthStart: number;
  monthEnd: number;
  monthsCount: number;
  recognizedRevenue: number;
  badDebtExpense: number;
  netRevenue: number;
  cogs: number;
  grossProfit: number;
  grossMarginPct: number;
  payrollCost: number;
  salesCommissionCost: number;
  marketingSpend: number;
  fixedAndVarOpex: number;
  totalOpex: number;
  ebitda: number; // Gross profit - totalOpex
  ebitdaMarginPct: number;
  debtInterestPaid: number;
  netIncome: number; // ebitda - debtInterestPaid
  cashCollected: number;
  capitalInjection: number;
  endingCash: number;
  endingMrr: number;
  endingArr: number;
  yoyArrGrowthPct: number | null;
  endingHeadcount: number;
  arrPerEmployee: number;
  ruleOf40Pct: number | null;
}

export interface CohortCell {
  ageMonth: number; // 0..11
  calendarMonthIndex: number | null;
  logoRetentionPct: number; // % of starting logos active
  ndrPct: number; // % of starting cohort MRR retained (incl. expansion)
  retainedCustomers: number;
  retainedMrr: number;
}

export interface CohortRow {
  cohortIndex: number; // 1-indexed start month
  label: string; // e.g. "Jan '27"
  startingCustomers: number;
  startingMrr: number;
  cells: CohortCell[];
}

export interface CohortCurvePoint {
  ageMonth: number;
  label: string; // "M0", "M1", ...
  blendedLogoPct: number;
  blendedNdrPct: number;
  selfServeLogoPct: number;
  enterpriseLogoPct: number;
  benchmarkLogoPct: number;
}

export interface CohortRetentionSummary {
  cohorts: CohortRow[];
  curve: CohortCurvePoint[];
  m12LogoRetentionPct: number;
  m12NdrPct: number;
  avgMonthlyLogoChurnPct: number;
}

export type BoardDeckSlideId =
  | 'overview'
  | 'unit-economics'
  | 'cohorts'
  | 'cash-working-capital'
  | 'annual-pnl'
  | 'cap-table'
  | 'scenarios';

export interface BoardDeckSlideConfig {
  id: BoardDeckSlideId;
  title: string;
  enabled: boolean;
  note: string;
}

export interface BoardDeckConfig {
  deckTitle: string;
  deckSubtitle: string;
  presenterNote: string;
  slides: BoardDeckSlideConfig[];
}
