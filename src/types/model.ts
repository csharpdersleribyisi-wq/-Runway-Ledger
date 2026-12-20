export type Department = 'Engineering' | 'Product & Design' | 'Go-to-Market' | 'Operations';

export interface PlannedHire {
  id: string;
  role: string;
  department: Department;
  annualSalary: number;
  count: number;
  startMonth: number; // 1-indexed relative to model start
  enabled: boolean;
  monthlyNewMrrQuota?: number; // Optional new MRR generated per person at full ramp
}

export type CashEventType = 'raise' | 'inflow' | 'outflow';

export interface CashEvent {
  id: string;
  label: string;
  type: CashEventType;
  amount: number;
  month: number; // 1-indexed
  enabled: boolean;
}

export interface MonthOverride {
  isActual?: boolean;
  endingMrr?: number;
  totalOpex?: number;
  endingCash?: number;
  note?: string;
}

export interface ModelInputs {
  scenarioName: string;
  startYear: number;
  startMonth: number; // 1..12
  horizonMonths: 24 | 36;
  startingCash: number;
  startingMrr: number;
  arpu: number;
  mrrGrowthRatePct: number; // Organic / baseline gross new MRR % per month
  annualGrowthDecayPct: number; // Annual percentage point taper on organic growth rate
  expansionRatePct: number; // Existing customer expansion % per month
  monthlyChurnPct: number; // Revenue churn % per month
  grossMarginPct: number; // %
  annualPrepaySharePct: number; // % of customers paying 12 months upfront annually
  annualDiscountPct: number; // % discount offered on annual upfront contracts
  baseMonthlyOpex: number; // Non-payroll fixed costs (infra, SaaS, legal)
  variableOpexPerHead: number; // Per-employee monthly seats/tooling/laptops
  monthlyMarketingSpend: number; // S&M spend
  payrollBurdenPct: number; // Taxes & benefits % on top of base salary
  cac: number; // Assumed Customer Acquisition Cost ($)
  gtmLinkEnabled: boolean; // Link marketing spend & GTM quota hires to New MRR
  gtmRampMonths: number; // Months for a new GTM hire to reach 100% quota
  cashEvents: CashEvent[];
  monthOverrides: Record<number, MonthOverride>;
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
  baselineEndingMrr: number;
  arr: number;
  cashCollected: number; // Actual cash collected (reflecting annual prepay vs monthly billing)
  workingCapitalBoost: number; // cashCollected - endingMrr
  grossProfit: number;
  cogs: number;
  activeHeadcount: number;
  payrollCost: number;
  fixedOpex: number;
  variableOpex: number;
  marketingSpend: number;
  totalOpex: number;
  totalExpenses: number; // cogs + totalOpex
  netBurn: number; // Operating net burn: totalOpex - grossProfit
  netCashBurn: number; // Cash-basis net burn after annual prepay timing
  capitalInjection: number; // Net of raises, one-off inflows, and one-off outflows
  eventsThisMonth: CashEvent[];
  netCashFlow: number; // -netBurn + capitalInjection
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
  actualsLastMonthIndex: number | null;
  cashVarianceVsPlan: number | null;
  mrrVarianceVsPlan: number | null;
  unitEconomics: UnitEconomics;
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
