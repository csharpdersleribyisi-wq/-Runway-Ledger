export type Department = 'Engineering' | 'Product & Design' | 'Go-to-Market' | 'Operations';

export interface PlannedHire {
  id: string;
  role: string;
  department: Department;
  annualSalary: number;
  count: number;
  startMonth: number; // 1-indexed relative to model start
  enabled: boolean;
}

export interface ModelInputs {
  scenarioName: string;
  startYear: number;
  startMonth: number; // 1..12
  horizonMonths: 24 | 36;
  startingCash: number;
  startingMrr: number;
  arpu: number;
  mrrGrowthRatePct: number; // Gross new MRR % per month
  expansionRatePct: number; // Existing customer expansion % per month
  monthlyChurnPct: number; // Revenue churn % per month
  grossMarginPct: number; // %
  baseMonthlyOpex: number; // Non-payroll fixed costs (infra, SaaS, legal)
  monthlyMarketingSpend: number; // S&M spend
  payrollBurdenPct: number; // Taxes & benefits % on top of base salary
  cac: number; // Assumed Customer Acquisition Cost ($)
  plannedRaiseAmount: number;
  plannedRaiseMonth: number;
  hires: PlannedHire[];
}

export interface MonthlyProjection {
  monthIndex: number; // 1-indexed
  dateLabel: string; // e.g. "Jan 2027"
  shortDateLabel: string; // e.g. "Jan '27"
  startingCash: number;
  endingCash: number;
  beginningMrr: number;
  newMrr: number;
  expansionMrr: number;
  churnedMrr: number;
  netNewMrr: number;
  endingMrr: number;
  arr: number;
  grossProfit: number;
  cogs: number;
  activeHeadcount: number;
  payrollCost: number;
  fixedOpex: number;
  marketingSpend: number;
  totalOpex: number;
  totalExpenses: number; // cogs + totalOpex
  netBurn: number; // totalOpex - grossProfit (positive = burning cash, negative = profitable)
  capitalInjection: number;
  netCashFlow: number; // -netBurn + capitalInjection
  isBreakEven: boolean;
  isZeroCash: boolean;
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
