import {
  BoardStressConfig,
  CashEvent,
  CohortCell,
  CohortCurvePoint,
  CohortRetentionSummary,
  CohortRow,
  DefaultAliveSolverResult,
  ExitWaterfallRow,
  ModelInputs,
  ModelSummary,
  MonteCarloMonthBand,
  MonteCarloResult,
  MonthlyCloseChecklistItem,
  MonthlyCloseState,
  MonthlyProjection,
  PeriodPnlRow,
  PlannedHire,
  RollingReforecastResult,
  ScenarioPreset,
  UnitEconomics,
} from '../types/model';
import { formatCurrency, formatMonthYear, formatSignedCurrency } from './formatters';

export const DEFAULT_CLOSE_CHECKLIST: MonthlyCloseChecklistItem[] = [
  { id: 'close-cash', label: 'Reconcile bank ending cash balance', completed: false },
  { id: 'close-mrr', label: 'Confirm ending MRR & churned accounts', completed: false },
  { id: 'close-opex', label: 'Verify payroll, sales commissions & vendor OpEx', completed: false },
  { id: 'close-notes', label: 'Annotate material variances (>5%)', completed: false },
  { id: 'close-reforecast', label: 'Update rolling re-forecast & Board memo', completed: false },
];

export function createDefaultCloseState(closeMonthIndex = 1): MonthlyCloseState {
  return {
    closeMonthIndex: Math.max(1, closeMonthIndex),
    checklist: DEFAULT_CLOSE_CHECKLIST.map((item) => ({ ...item })),
  };
}

export const DEFAULT_BOARD_STRESS: BoardStressConfig = {
  downsideGrowthDeltaPct: -3.0,
  downsideChurnDeltaPct: 1.5,
  upsideGrowthDeltaPct: 3.0,
  upsideChurnDeltaPct: -0.8,
};

export const DEFAULT_HIRES: PlannedHire[] = [
  {
    id: 'hire-founders',
    role: 'Founding Team (2 Co-Founders)',
    department: 'Operations',
    annualSalary: 125000,
    count: 2,
    startMonth: 1,
    triggerType: 'month',
    mrrTriggerThreshold: 0,
    enabled: true,
    monthlyNewMrrQuota: 0,
  },
  {
    id: 'hire-founding-eng',
    role: 'Founding Engineers',
    department: 'Engineering',
    annualSalary: 155000,
    count: 2,
    startMonth: 1,
    triggerType: 'month',
    mrrTriggerThreshold: 0,
    enabled: true,
    monthlyNewMrrQuota: 0,
  },
  {
    id: 'hire-designer',
    role: 'Senior Product Designer',
    department: 'Product & Design',
    annualSalary: 145000,
    count: 1,
    startMonth: 3,
    triggerType: 'month',
    mrrTriggerThreshold: 35000,
    enabled: true,
    monthlyNewMrrQuota: 0,
  },
  {
    id: 'hire-ae-1',
    role: 'Account Executive',
    department: 'Go-to-Market',
    annualSalary: 130000,
    count: 1,
    startMonth: 5,
    triggerType: 'month',
    mrrTriggerThreshold: 40000,
    enabled: true,
    monthlyNewMrrQuota: 5500,
  },
  {
    id: 'hire-fullstack',
    role: 'Full-Stack Engineer',
    department: 'Engineering',
    annualSalary: 165000,
    count: 1,
    startMonth: 8,
    triggerType: 'month',
    mrrTriggerThreshold: 55000,
    enabled: true,
    monthlyNewMrrQuota: 0,
  },
  {
    id: 'hire-growth',
    role: 'Growth & Lifecycle Marketer',
    department: 'Go-to-Market',
    annualSalary: 125000,
    count: 1,
    startMonth: 11,
    triggerType: 'mrr',
    mrrTriggerThreshold: 65000,
    enabled: true,
    monthlyNewMrrQuota: 2800,
  },
  {
    id: 'hire-cs',
    role: 'Customer Success Lead',
    department: 'Go-to-Market',
    annualSalary: 110000,
    count: 1,
    startMonth: 15,
    triggerType: 'mrr',
    mrrTriggerThreshold: 95000,
    enabled: true,
    monthlyNewMrrQuota: 1200,
  },
];

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'seed-baseline',
    name: 'Seed Baseline',
    summary: '$1.8M cash, GTM-linked new MRR, milestone hiring, controlled burn.',
    inputs: {
      scenarioName: 'Seed Baseline',
      startYear: 2027,
      startMonth: 1,
      horizonMonths: 36,
      startingCash: 1800000,
      startingFounderOwnershipPct: 72,
      startingEsopPoolPct: 10,
      startingMrr: 28000,
      arpu: 280,
      mrrGrowthRatePct: 7.5,
      annualGrowthDecayPct: 1.5,
      expansionRatePct: 1.5,
      monthlyChurnPct: 2.8,
      segmentedRevenueEnabled: false,
      enterpriseSharePct: 30,
      enterpriseArpu: 1850,
      enterpriseChurnPct: 0.9,
      enterpriseSalesCycleMonths: 3,
      grossMarginPct: 82,
      annualPrepaySharePct: 20,
      annualDiscountPct: 10,
      baseMonthlyOpex: 10500,
      variableOpexPerHead: 450,
      monthlyMarketingSpend: 9500,
      marketingPctOfMrr: 15,
      hiringCashFloorEnabled: true,
      hiringCashFloor: 250000,
      payrollBurdenPct: 18,
      annualSalaryRaisePct: 4,
      salesCommissionPct: 8,
      cac: 1450,
      gtmLinkEnabled: true,
      gtmRampMonths: 3,
      usageBillingEnabled: false,
      usageShareOfMrrPct: 20,
      usageGrowthRatePct: 3,
      dsoDays: 30,
      delinquencyRatePct: 1.5,
      dpoDays: 20,
      boardStress: { ...DEFAULT_BOARD_STRESS },
      cashEvents: [
        {
          id: 'evt-soc2',
          label: 'SOC2 Audit & Security Tooling',
          type: 'outflow',
          amount: 28000,
          month: 4,
          enabled: true,
        },
      ],
      monthOverrides: {},
      hires: DEFAULT_HIRES.map((h) => ({ ...h })),
    },
  },
  {
    id: 'hypergrowth-blitz',
    name: 'Series A Blitzscale',
    summary: 'Segmented Self-Serve + Enterprise GTM, $4.5M Series A with 15% ESOP refresh.',
    inputs: {
      scenarioName: 'Series A Blitzscale',
      startYear: 2027,
      startMonth: 1,
      horizonMonths: 36,
      startingCash: 2400000,
      startingFounderOwnershipPct: 62,
      startingEsopPoolPct: 10,
      startingMrr: 55000,
      arpu: 240,
      mrrGrowthRatePct: 9.5,
      annualGrowthDecayPct: 1.8,
      expansionRatePct: 2.2,
      monthlyChurnPct: 3.4,
      segmentedRevenueEnabled: true,
      enterpriseSharePct: 40,
      enterpriseArpu: 2400,
      enterpriseChurnPct: 0.8,
      enterpriseSalesCycleMonths: 3,
      grossMarginPct: 80,
      annualPrepaySharePct: 25,
      annualDiscountPct: 10,
      baseMonthlyOpex: 18000,
      variableOpexPerHead: 600,
      monthlyMarketingSpend: 24000,
      marketingPctOfMrr: 18,
      hiringCashFloorEnabled: true,
      hiringCashFloor: 400000,
      payrollBurdenPct: 20,
      annualSalaryRaisePct: 4,
      salesCommissionPct: 10,
      cac: 2200,
      gtmLinkEnabled: true,
      gtmRampMonths: 3,
      usageBillingEnabled: false,
      usageShareOfMrrPct: 20,
      usageGrowthRatePct: 3,
      dsoDays: 45,
      delinquencyRatePct: 1.0,
      dpoDays: 30,
      boardStress: { ...DEFAULT_BOARD_STRESS },
      cashEvents: [
        {
          id: 'evt-series-a',
          label: 'Series A Equity Round',
          type: 'raise',
          amount: 4500000,
          preMoneyValuation: 18000000,
          esopPoolTargetPct: 15,
          month: 12,
          enabled: true,
        },
        {
          id: 'evt-office-deposit',
          label: 'HQ Office Lease Deposit',
          type: 'outflow',
          amount: 65000,
          month: 7,
          enabled: true,
        },
      ],
      monthOverrides: {},
      hires: [
        ...DEFAULT_HIRES.map((h) => ({ ...h })),
        {
          id: 'hire-infra',
          role: 'Infrastructure / DevOps Engineer',
          department: 'Engineering',
          annualSalary: 175000,
          count: 2,
          startMonth: 4,
          triggerType: 'month',
          mrrTriggerThreshold: 0,
          enabled: true,
          monthlyNewMrrQuota: 0,
        },
        {
          id: 'hire-sdr',
          role: 'Sales Development Reps',
          department: 'Go-to-Market',
          annualSalary: 95000,
          count: 2,
          startMonth: 6,
          triggerType: 'month',
          mrrTriggerThreshold: 0,
          enabled: true,
          monthlyNewMrrQuota: 3500,
        },
        {
          id: 'hire-pm',
          role: 'Product Manager',
          department: 'Product & Design',
          annualSalary: 160000,
          count: 1,
          startMonth: 9,
          triggerType: 'month',
          mrrTriggerThreshold: 0,
          enabled: true,
          monthlyNewMrrQuota: 0,
        },
      ],
    },
  },
  {
    id: 'lean-default-alive',
    name: 'Lean Default-Alive',
    summary: 'Tight opex, R&D tax credit inflow, engineered for rapid break-even.',
    inputs: {
      scenarioName: 'Lean Default-Alive',
      startYear: 2027,
      startMonth: 1,
      horizonMonths: 36,
      startingCash: 1100000,
      startingFounderOwnershipPct: 80,
      startingEsopPoolPct: 10,
      startingMrr: 32000,
      arpu: 240,
      mrrGrowthRatePct: 7.0,
      annualGrowthDecayPct: 1.0,
      expansionRatePct: 1.8,
      monthlyChurnPct: 2.0,
      segmentedRevenueEnabled: false,
      enterpriseSharePct: 25,
      enterpriseArpu: 1600,
      enterpriseChurnPct: 0.8,
      enterpriseSalesCycleMonths: 2,
      grossMarginPct: 85,
      annualPrepaySharePct: 30,
      annualDiscountPct: 10,
      baseMonthlyOpex: 6500,
      variableOpexPerHead: 350,
      monthlyMarketingSpend: 4500,
      marketingPctOfMrr: 10,
      hiringCashFloorEnabled: true,
      hiringCashFloor: 200000,
      payrollBurdenPct: 16,
      annualSalaryRaisePct: 3,
      salesCommissionPct: 5,
      cac: 900,
      gtmLinkEnabled: true,
      gtmRampMonths: 3,
      usageBillingEnabled: false,
      usageShareOfMrrPct: 20,
      usageGrowthRatePct: 3,
      dsoDays: 15,
      delinquencyRatePct: 1.0,
      dpoDays: 20,
      boardStress: { ...DEFAULT_BOARD_STRESS },
      cashEvents: [
        {
          id: 'evt-rd-tax',
          label: 'R&D Tax Credit Refund',
          type: 'inflow',
          amount: 85000,
          month: 9,
          enabled: true,
        },
      ],
      monthOverrides: {},
      hires: [
        {
          id: 'hire-founders-lean',
          role: 'Founding Team (2 Co-Founders)',
          department: 'Operations',
          annualSalary: 105000,
          count: 2,
          startMonth: 1,
          triggerType: 'month',
          mrrTriggerThreshold: 0,
          enabled: true,
          monthlyNewMrrQuota: 0,
        },
        {
          id: 'hire-eng-lean',
          role: 'Founding Engineer',
          department: 'Engineering',
          annualSalary: 145000,
          count: 1,
          startMonth: 1,
          triggerType: 'month',
          mrrTriggerThreshold: 0,
          enabled: true,
          monthlyNewMrrQuota: 0,
        },
        {
          id: 'hire-fullstack-lean',
          role: 'Product Engineer',
          department: 'Engineering',
          annualSalary: 150000,
          count: 1,
          startMonth: 7,
          triggerType: 'month',
          mrrTriggerThreshold: 0,
          enabled: true,
          monthlyNewMrrQuota: 0,
        },
        {
          id: 'hire-ae-lean',
          role: 'First Account Executive',
          department: 'Go-to-Market',
          annualSalary: 120000,
          count: 1,
          startMonth: 12,
          triggerType: 'mrr',
          mrrTriggerThreshold: 60000,
          enabled: true,
          monthlyNewMrrQuota: 5000,
        },
      ],
    },
  },
  {
    id: 'stress-test',
    name: 'High-Churn Stress Test',
    summary: 'Slowing 4.5% organic growth with 5.2% churn to test zero-cash resilience.',
    inputs: {
      scenarioName: 'High-Churn Stress Test',
      startYear: 2027,
      startMonth: 1,
      horizonMonths: 36,
      startingCash: 1350000,
      startingFounderOwnershipPct: 70,
      startingEsopPoolPct: 10,
      startingMrr: 26000,
      arpu: 220,
      mrrGrowthRatePct: 4.5,
      annualGrowthDecayPct: 1.5,
      expansionRatePct: 0.8,
      monthlyChurnPct: 5.2,
      segmentedRevenueEnabled: false,
      enterpriseSharePct: 25,
      enterpriseArpu: 1600,
      enterpriseChurnPct: 1.2,
      enterpriseSalesCycleMonths: 3,
      grossMarginPct: 78,
      annualPrepaySharePct: 10,
      annualDiscountPct: 12,
      baseMonthlyOpex: 12000,
      variableOpexPerHead: 500,
      monthlyMarketingSpend: 11000,
      marketingPctOfMrr: 12,
      hiringCashFloorEnabled: false,
      hiringCashFloor: 250000,
      payrollBurdenPct: 18,
      annualSalaryRaisePct: 3,
      salesCommissionPct: 8,
      cac: 1750,
      gtmLinkEnabled: true,
      gtmRampMonths: 3,
      usageBillingEnabled: false,
      usageShareOfMrrPct: 20,
      usageGrowthRatePct: 3,
      dsoDays: 40,
      delinquencyRatePct: 2.5,
      dpoDays: 15,
      boardStress: { ...DEFAULT_BOARD_STRESS },
      cashEvents: [],
      monthOverrides: {},
      hires: DEFAULT_HIRES.map((h) => ({ ...h })),
    },
  },
];

/**
 * Safely migrates any older saved ModelInputs object into the latest schema.
 */
export function normalizeModelInputs(raw: Partial<ModelInputs>): ModelInputs {
  const base = SCENARIO_PRESETS[0].inputs;

  let cashEvents: CashEvent[] = Array.isArray(raw.cashEvents)
    ? raw.cashEvents.map((e) => ({
        ...e,
        preMoneyValuation:
          typeof e.preMoneyValuation === 'number'
            ? e.preMoneyValuation
            : e.type === 'raise'
            ? Math.max(e.amount * 4, 8000000)
            : undefined,
        valuationCap:
          typeof e.valuationCap === 'number'
            ? e.valuationCap
            : e.type === 'safe'
            ? Math.max(e.amount * 5, 8000000)
            : undefined,
        safeDiscountPct:
          typeof e.safeDiscountPct === 'number'
            ? e.safeDiscountPct
            : e.type === 'safe'
            ? 20
            : undefined,
        interestRatePct:
          typeof e.interestRatePct === 'number'
            ? e.interestRatePct
            : e.type === 'debt'
            ? 11
            : undefined,
        termMonths:
          typeof e.termMonths === 'number'
            ? e.termMonths
            : e.type === 'debt'
            ? 36
            : undefined,
        interestOnlyMonths:
          typeof e.interestOnlyMonths === 'number'
            ? e.interestOnlyMonths
            : e.type === 'debt'
            ? 6
            : undefined,
      }))
    : [];

  if (!Array.isArray(raw.cashEvents) && typeof raw.plannedRaiseAmount === 'number' && raw.plannedRaiseAmount > 0) {
    cashEvents = [
      {
        id: 'evt-migrated-raise',
        label: 'Planned Raise / Bridge',
        type: 'raise',
        amount: raw.plannedRaiseAmount,
        preMoneyValuation: Math.max(raw.plannedRaiseAmount * 4, 8000000),
        month: raw.plannedRaiseMonth || 12,
        enabled: true,
      },
    ];
  }

  const hires: PlannedHire[] = Array.isArray(raw.hires)
    ? raw.hires.map((h) => ({
        ...h,
        triggerType: h.triggerType === 'mrr' ? 'mrr' : 'month',
        mrrTriggerThreshold:
          typeof h.mrrTriggerThreshold === 'number' ? h.mrrTriggerThreshold : 0,
        monthlyNewMrrQuota:
          typeof h.monthlyNewMrrQuota === 'number'
            ? h.monthlyNewMrrQuota
            : h.department === 'Go-to-Market'
            ? 4500
            : 0,
      }))
    : base.hires.map((h) => ({ ...h }));

  const boardStress: BoardStressConfig = {
    downsideGrowthDeltaPct:
      typeof raw.boardStress?.downsideGrowthDeltaPct === 'number'
        ? raw.boardStress.downsideGrowthDeltaPct
        : DEFAULT_BOARD_STRESS.downsideGrowthDeltaPct,
    downsideChurnDeltaPct:
      typeof raw.boardStress?.downsideChurnDeltaPct === 'number'
        ? raw.boardStress.downsideChurnDeltaPct
        : DEFAULT_BOARD_STRESS.downsideChurnDeltaPct,
    upsideGrowthDeltaPct:
      typeof raw.boardStress?.upsideGrowthDeltaPct === 'number'
        ? raw.boardStress.upsideGrowthDeltaPct
        : DEFAULT_BOARD_STRESS.upsideGrowthDeltaPct,
    upsideChurnDeltaPct:
      typeof raw.boardStress?.upsideChurnDeltaPct === 'number'
        ? raw.boardStress.upsideChurnDeltaPct
        : DEFAULT_BOARD_STRESS.upsideChurnDeltaPct,
  };

  const startingFounderOwnershipPct =
    typeof raw.startingFounderOwnershipPct === 'number'
      ? Math.min(100, Math.max(1, raw.startingFounderOwnershipPct))
      : 72;
  const maxEsop = Math.max(0, 100 - startingFounderOwnershipPct);
  const startingEsopPoolPct =
    typeof raw.startingEsopPoolPct === 'number'
      ? Math.min(maxEsop, Math.max(0, raw.startingEsopPoolPct))
      : Math.min(maxEsop, 10);

  const validHorizons = new Set([24, 36, 48, 60]);
  const horizonMonths: 24 | 36 | 48 | 60 =
    typeof raw.horizonMonths === 'number' && validHorizons.has(raw.horizonMonths)
      ? (raw.horizonMonths as 24 | 36 | 48 | 60)
      : base.horizonMonths;

  return {
    ...base,
    ...raw,
    horizonMonths,
    startingFounderOwnershipPct,
    startingEsopPoolPct,
    segmentedRevenueEnabled:
      typeof raw.segmentedRevenueEnabled === 'boolean' ? raw.segmentedRevenueEnabled : false,
    enterpriseSharePct:
      typeof raw.enterpriseSharePct === 'number'
        ? Math.min(95, Math.max(0, raw.enterpriseSharePct))
        : 30,
    enterpriseArpu:
      typeof raw.enterpriseArpu === 'number' ? Math.max(50, raw.enterpriseArpu) : 1850,
    enterpriseChurnPct:
      typeof raw.enterpriseChurnPct === 'number' ? Math.max(0, raw.enterpriseChurnPct) : 0.9,
    enterpriseSalesCycleMonths:
      typeof raw.enterpriseSalesCycleMonths === 'number'
        ? Math.min(12, Math.max(0, Math.round(raw.enterpriseSalesCycleMonths)))
        : 3,
    annualGrowthDecayPct:
      typeof raw.annualGrowthDecayPct === 'number' ? raw.annualGrowthDecayPct : 1.5,
    annualPrepaySharePct:
      typeof raw.annualPrepaySharePct === 'number' ? raw.annualPrepaySharePct : 20,
    annualDiscountPct:
      typeof raw.annualDiscountPct === 'number' ? raw.annualDiscountPct : 10,
    variableOpexPerHead:
      typeof raw.variableOpexPerHead === 'number' ? raw.variableOpexPerHead : 450,
    marketingPctOfMrr:
      typeof raw.marketingPctOfMrr === 'number' ? Math.max(0, raw.marketingPctOfMrr) : 0,
    hiringCashFloorEnabled:
      typeof raw.hiringCashFloorEnabled === 'boolean' ? raw.hiringCashFloorEnabled : false,
    hiringCashFloor:
      typeof raw.hiringCashFloor === 'number' ? Math.max(0, raw.hiringCashFloor) : 250000,
    annualSalaryRaisePct:
      typeof raw.annualSalaryRaisePct === 'number'
        ? Math.min(20, Math.max(0, raw.annualSalaryRaisePct))
        : 0,
    salesCommissionPct:
      typeof raw.salesCommissionPct === 'number'
        ? Math.min(30, Math.max(0, raw.salesCommissionPct))
        : 0,
    gtmLinkEnabled:
      typeof raw.gtmLinkEnabled === 'boolean' ? raw.gtmLinkEnabled : true,
    gtmRampMonths:
      typeof raw.gtmRampMonths === 'number' ? Math.max(1, raw.gtmRampMonths) : 3,
    usageBillingEnabled:
      typeof raw.usageBillingEnabled === 'boolean' ? raw.usageBillingEnabled : false,
    usageShareOfMrrPct:
      typeof raw.usageShareOfMrrPct === 'number'
        ? Math.min(80, Math.max(0, raw.usageShareOfMrrPct))
        : 20,
    usageGrowthRatePct:
      typeof raw.usageGrowthRatePct === 'number'
        ? Math.min(20, Math.max(0, raw.usageGrowthRatePct))
        : 3,
    dsoDays:
      typeof raw.dsoDays === 'number' ? Math.min(90, Math.max(0, raw.dsoDays)) : 30,
    delinquencyRatePct:
      typeof raw.delinquencyRatePct === 'number'
        ? Math.min(10, Math.max(0, raw.delinquencyRatePct))
        : 1.5,
    dpoDays:
      typeof raw.dpoDays === 'number' ? Math.min(60, Math.max(0, raw.dpoDays)) : 20,
    boardStress,
    cashEvents,
    monthOverrides:
      raw.monthOverrides && typeof raw.monthOverrides === 'object'
        ? raw.monthOverrides
        : {},
    monthlyCloseState:
      raw.monthlyCloseState && Array.isArray(raw.monthlyCloseState.checklist)
        ? {
            closeMonthIndex: Math.max(1, Math.round(raw.monthlyCloseState.closeMonthIndex || 1)),
            checklist: raw.monthlyCloseState.checklist.map((item) => ({
              id: String(item.id),
              label: String(item.label),
              completed: Boolean(item.completed),
            })),
            lastClosedAt: raw.monthlyCloseState.lastClosedAt,
          }
        : createDefaultCloseState(1),
    hires,
  };
}

interface SimulationStepOptions {
  applyOverrides: boolean;
  growthShocks?: number[];
  churnShocks?: number[];
}

interface ActiveDebtTranche {
  initialPrincipal: number;
  principalRemaining: number;
  startMonth: number;
  monthlyRate: number;
  termMonths: number;
  ioMonths: number;
}

interface PendingSafeNote {
  amount: number;
  valuationCap: number;
  discountPct: number;
}

function simulateMonths(
  inputs: ModelInputs,
  totalMonths: number,
  options: SimulationStepOptions
): {
  months: MonthlyProjection[];
  resolvedHireStartMonths: Record<string, number | null>;
  frozenHireIds: Set<string>;
  delayedHireIds: Set<string>;
} {
  const result: MonthlyProjection[] = [];
  const burdenMultiplier = 1 + inputs.payrollBurdenPct / 100;
  const rampMonths = Math.max(1, Math.round(inputs.gtmRampMonths || 3));

  const annualShare = Math.min(1, Math.max(0, (inputs.annualPrepaySharePct || 0) / 100));
  const annualDiscount = Math.min(0.5, Math.max(0, (inputs.annualDiscountPct || 0) / 100));
  const annualSurvival12m = Math.pow(
    Math.max(0, 1 - inputs.monthlyChurnPct / 100),
    12
  );
  const annualRenewalQueue = new Array<number>(totalMonths + 24).fill(0);
  if (annualShare > 0 && inputs.startingMrr > 0) {
    const monthlyExistingRenewal = (inputs.startingMrr * annualShare) / 12;
    for (let k = 1; k <= 12; k++) {
      annualRenewalQueue[k] =
        monthlyExistingRenewal *
        Math.pow(Math.max(0, 1 - inputs.monthlyChurnPct / 100), k - 1);
    }
  }

  const deferredRevTranches: Array<{ remainingMonths: number; monthlyAmt: number }> = [];
  if (annualShare > 0 && inputs.startingMrr > 0) {
    const initAnnualAmt = inputs.startingMrr * annualShare * 12 * (1 - annualDiscount);
    deferredRevTranches.push({ remainingMonths: 6, monthlyAmt: initAnnualAmt / 12 });
  }

  let currentOwnershipPct = Math.min(
    100,
    Math.max(1, inputs.startingFounderOwnershipPct ?? 72)
  );
  let currentEsopPct = Math.min(
    Math.max(0, 100 - currentOwnershipPct),
    Math.max(0, inputs.startingEsopPoolPct ?? 10)
  );
  let currentInvestorPct = Math.max(0, 100 - currentOwnershipPct - currentEsopPct);

  const activeDebtTranches: ActiveDebtTranche[] = [];
  let pendingSafes: PendingSafeNote[] = [];

  // Segmented Self-Serve vs Enterprise state & pipeline lag queue
  const segEnabled = Boolean(inputs.segmentedRevenueEnabled);
  const entShare = segEnabled
    ? Math.min(0.95, Math.max(0, (inputs.enterpriseSharePct || 0) / 100))
    : 0;
  const salesLag = segEnabled
    ? Math.min(12, Math.max(0, Math.round(inputs.enterpriseSalesCycleMonths || 0)))
    : 0;
  const enterprisePipelineQueue = new Array<number>(totalMonths + 16).fill(0);

  // Track resolved start month, plus any hires frozen or delayed by cash-floor guardrail
  const resolvedHireStartMonths: Record<string, number | null> = {};
  const frozenHireIds = new Set<string>();
  const delayedHireIds = new Set<string>();
  for (const hire of inputs.hires) {
    resolvedHireStartMonths[hire.id] = null;
  }

  for (let m = 1; m <= totalMonths; m++) {
    const prev = result[m - 2];
    const { full: dateLabel, short: shortDateLabel } = formatMonthYear(
      inputs.startYear,
      inputs.startMonth,
      m - 1
    );

    const startingCash = m === 1 ? inputs.startingCash : prev.endingCash;
    const beginningMrr = m === 1 ? inputs.startingMrr : prev.endingMrr;
    const begSelfServeMrr =
      m === 1 ? inputs.startingMrr * (1 - entShare) : prev.selfServeEndingMrr;
    const begEnterpriseMrr =
      m === 1 ? inputs.startingMrr * entShare : prev.enterpriseEndingMrr;

    // Resolve month-triggered and MRR-milestone hires while enforcing optional cash guardrail
    let frozenThisMonth = 0;
    for (const hire of inputs.hires) {
      if (!hire.enabled) continue;
      if (resolvedHireStartMonths[hire.id] !== null) continue;

      const isMrrMode = hire.triggerType === 'mrr';
      const isDayOneTeam = !isMrrMode && hire.startMonth <= 1;
      const eligibilityMet = isMrrMode
        ? beginningMrr >= (hire.mrrTriggerThreshold || 0)
        : m >= hire.startMonth;

      if (!eligibilityMet) continue;

      const blockedByCashFloor =
        inputs.hiringCashFloorEnabled &&
        !isDayOneTeam &&
        startingCash < (inputs.hiringCashFloor || 0);

      if (blockedByCashFloor) {
        frozenThisMonth++;
        if (m <= inputs.horizonMonths) {
          frozenHireIds.add(hire.id);
        }
      } else {
        resolvedHireStartMonths[hire.id] = m;
        if (m <= inputs.horizonMonths && frozenHireIds.has(hire.id)) {
          frozenHireIds.delete(hire.id);
          delayedHireIds.add(hire.id);
        }
      }
    }

    // Dynamic organic growth rate tapers smoothly with annualGrowthDecayPct (+ optional MC shock)
    const yearsElapsed = (m - 1) / 12;
    const growthShock = options.growthShocks?.[m - 1] ?? 0;
    const churnShock = options.churnShocks?.[m - 1] ?? 0;
    const effectiveOrganicGrowthPct = Math.max(
      0,
      inputs.mrrGrowthRatePct - inputs.annualGrowthDecayPct * yearsElapsed + growthShock
    );
    const effectiveSelfServeChurnPct = Math.max(0, inputs.monthlyChurnPct + churnShock);
    const effectiveEnterpriseChurnPct = segEnabled
      ? Math.max(0, (inputs.enterpriseChurnPct ?? 0.9) + churnShock * 0.5)
      : effectiveSelfServeChurnPct;
    const organicNewMrr = beginningMrr * (effectiveOrganicGrowthPct / 100);

    // Dynamic marketing S&M scales as % of MRR with a monthly floor
    const marketingSpend = Math.max(
      inputs.monthlyMarketingSpend,
      beginningMrr * ((inputs.marketingPctOfMrr || 0) / 100)
    );

    // GTM-linked new MRR from paid marketing & quota-carrying GTM hires
    let gtmPaidNewMrr = 0;
    let gtmHireNewMrr = 0;
    const effectiveBlendedArpu = segEnabled
      ? Math.max(1, inputs.arpu * (1 - entShare) + (inputs.enterpriseArpu || inputs.arpu) * entShare)
      : Math.max(1, inputs.arpu);
    if (inputs.gtmLinkEnabled) {
      if (inputs.cac > 0 && marketingSpend > 0 && effectiveBlendedArpu > 0) {
        gtmPaidNewMrr = (marketingSpend / inputs.cac) * effectiveBlendedArpu;
      }
      for (const hire of inputs.hires) {
        const effectiveStart = resolvedHireStartMonths[hire.id];
        if (
          hire.enabled &&
          effectiveStart !== null &&
          effectiveStart <= m &&
          hire.count > 0 &&
          (hire.monthlyNewMrrQuota || 0) > 0
        ) {
          const tenureMonths = m - effectiveStart + 1;
          const rampFactor = Math.min(1, tenureMonths / rampMonths);
          gtmHireNewMrr += hire.count * (hire.monthlyNewMrrQuota || 0) * rampFactor;
        }
      }
    }

    let newMrr = 0;
    let expansionMrr = 0;
    let churnedMrr = 0;
    let formulaSelfServeEnding = 0;
    let formulaEnterpriseEnding = 0;

    if (!segEnabled) {
      newMrr = organicNewMrr + gtmPaidNewMrr + gtmHireNewMrr;
      expansionMrr = beginningMrr * (inputs.expansionRatePct / 100);
      churnedMrr = beginningMrr * (effectiveSelfServeChurnPct / 100);
      formulaSelfServeEnding = Math.max(0, beginningMrr + newMrr + expansionMrr - churnedMrr);
      formulaEnterpriseEnding = 0;
    } else {
      // Self-serve books immediately; Enterprise GTM bookings enter pipeline queue delayed by salesLag
      const selfServeNew = organicNewMrr * (1 - entShare) + gtmPaidNewMrr * (1 - entShare);
      const enterpriseBooked = organicNewMrr * entShare + gtmPaidNewMrr * entShare + gtmHireNewMrr;
      if (salesLag === 0) {
        enterprisePipelineQueue[m] += enterpriseBooked;
      } else if (m + salesLag < enterprisePipelineQueue.length) {
        enterprisePipelineQueue[m + salesLag] += enterpriseBooked;
      }
      const enterpriseActivated = enterprisePipelineQueue[m] || 0;

      const ssExp = begSelfServeMrr * (inputs.expansionRatePct / 100);
      const entExp = begEnterpriseMrr * (inputs.expansionRatePct / 100);
      const ssChurn = begSelfServeMrr * (effectiveSelfServeChurnPct / 100);
      const entChurn = begEnterpriseMrr * (effectiveEnterpriseChurnPct / 100);

      newMrr = selfServeNew + enterpriseActivated;
      expansionMrr = ssExp + entExp;
      churnedMrr = ssChurn + entChurn;
      formulaSelfServeEnding = Math.max(0, begSelfServeMrr + selfServeNew + ssExp - ssChurn);
      formulaEnterpriseEnding = Math.max(
        0,
        begEnterpriseMrr + enterpriseActivated + entExp - entChurn
      );
    }

    const usageMrr = inputs.usageBillingEnabled
      ? m === 1
        ? beginningMrr * ((inputs.usageShareOfMrrPct || 20) / 100)
        : (result[m - 2]?.usageMrr || 0) * (1 + (inputs.usageGrowthRatePct || 3) / 100)
      : 0;

    const formulaEndingMrr = formulaSelfServeEnding + formulaEnterpriseEnding + usageMrr;

    const override = options.applyOverrides ? inputs.monthOverrides?.[m] : undefined;
    const endingMrr =
      override && typeof override.endingMrr === 'number'
        ? Math.max(0, override.endingMrr)
        : formulaEndingMrr;

    let selfServeEndingMrr = formulaSelfServeEnding;
    let enterpriseEndingMrr = formulaEnterpriseEnding;
    if (override && typeof override.endingMrr === 'number' && formulaEndingMrr > 0) {
      const scale = endingMrr / formulaEndingMrr;
      selfServeEndingMrr = formulaSelfServeEnding * scale;
      enterpriseEndingMrr = formulaEnterpriseEnding * scale;
    }

    const netNewMrr = endingMrr - beginningMrr;
    const arr = endingMrr * 12;

    const grossProfit = endingMrr * (inputs.grossMarginPct / 100);
    const cogs = endingMrr - grossProfit;

    const raiseYears = Math.floor((m - 1) / 12);
    const salaryRaiseMult = Math.pow(
      1 + Math.max(0, inputs.annualSalaryRaisePct || 0) / 100,
      raiseYears
    );

    let activeHeadcount = 0;
    let basePayrollCost = 0;
    let payrollCost = 0;
    const departmentPayroll = {
      Engineering: 0,
      'Product & Design': 0,
      'Go-to-Market': 0,
      Operations: 0,
    };
    for (const hire of inputs.hires) {
      const effectiveStart = resolvedHireStartMonths[hire.id];
      if (hire.enabled && effectiveStart !== null && effectiveStart <= m && hire.count > 0) {
        const baseCost = hire.count * (hire.annualSalary / 12) * burdenMultiplier;
        const cost = baseCost * salaryRaiseMult;
        activeHeadcount += hire.count;
        basePayrollCost += baseCost;
        payrollCost += cost;
        departmentPayroll[hire.department] = (departmentPayroll[hire.department] || 0) + cost;
      }
    }
    const salaryRaiseCostDelta = Math.max(0, payrollCost - basePayrollCost);

    const salesCommissionCost =
      (inputs.salesCommissionPct || 0) > 0 && newMrr > 0
        ? newMrr * 12 * ((inputs.salesCommissionPct || 0) / 100)
        : 0;

    const fixedOpex = inputs.baseMonthlyOpex;
    const variableOpex = activeHeadcount * inputs.variableOpexPerHead;
    const formulaTotalOpex =
      payrollCost + salesCommissionCost + fixedOpex + variableOpex + marketingSpend;

    const totalOpex =
      override && typeof override.totalOpex === 'number'
        ? Math.max(0, override.totalOpex)
        : formulaTotalOpex;

    const totalExpenses = cogs + totalOpex;
    const netBurn = totalOpex - grossProfit;

    // Working Capital: Days Sales Outstanding (DSO) & Bad Debt Delinquency
    const dsoDays = Math.min(90, Math.max(0, inputs.dsoDays ?? 30));
    const delinquencyRate = Math.min(0.2, Math.max(0, (inputs.delinquencyRatePct ?? 1.5) / 100));
    const dpoDays = Math.min(60, Math.max(0, inputs.dpoDays ?? 20));

    const monthlyGrossBilled = endingMrr * (1 - annualShare);
    const badDebtExpense = monthlyGrossBilled * delinquencyRate;
    const monthlyNetBilled = Math.max(0, monthlyGrossBilled - badDebtExpense);
    const dsoRatio = dsoDays / 30;
    const accountsReceivable = monthlyNetBilled * dsoRatio;
    const prevAr = prev
      ? prev.accountsReceivable
      : inputs.startingMrr * (1 - annualShare) * (1 - delinquencyRate) * dsoRatio;
    const monthlyCollectedCash = Math.max(0, monthlyNetBilled + prevAr - accountsReceivable);

    // Annual upfront billing & Deferred Revenue schedule
    const newAnnualMrr = (newMrr + expansionMrr) * annualShare;
    const renewingAnnualMrr = annualRenewalQueue[m] || 0;
    const annualBilledMrr = newAnnualMrr + renewingAnnualMrr;
    const annualUpfrontCash = annualBilledMrr * 12 * (1 - annualDiscount);
    if (annualBilledMrr > 0 && m + 12 < annualRenewalQueue.length) {
      annualRenewalQueue[m + 12] += annualBilledMrr * annualSurvival12m;
    }

    if (annualUpfrontCash > 0) {
      deferredRevTranches.push({ remainingMonths: 11, monthlyAmt: annualUpfrontCash / 12 });
    }
    const deferredRevenue = deferredRevTranches.reduce(
      (sum, t) => sum + Math.max(0, t.remainingMonths) * t.monthlyAmt,
      0
    );
    for (const t of deferredRevTranches) {
      t.remainingMonths--;
    }

    // Working Capital: Accounts Payable & Vendor DPO lag
    const nonPayrollOpex = fixedOpex + variableOpex + marketingSpend;
    const dpoRatio = dpoDays / 30;
    const accountsPayable = nonPayrollOpex * dpoRatio;
    const prevAp = prev ? prev.accountsPayable : nonPayrollOpex * dpoRatio;
    const cashPaidNonPayroll = Math.max(0, nonPayrollOpex + prevAp - accountsPayable);

    const cashCollected = Math.max(0, monthlyCollectedCash + annualUpfrontCash);
    const workingCapitalBoost = cashCollected - endingMrr;
    const cashExpenses = cogs + payrollCost + salesCommissionCost + cashPaidNonPayroll;
    const netCashBurn = cashExpenses - cashCollected;

    // Productivity & efficiency metrics
    const arrPerEmployee = arr / Math.max(1, activeHeadcount);
    const mrr3mPrior = m >= 4 && result[m - 4] ? result[m - 4].endingMrr : inputs.startingMrr;
    const netNewArrQuarter = (endingMrr - mrr3mPrior) * 4;
    const smQuarter =
      marketingSpend +
      salesCommissionCost +
      (prev ? prev.marketingSpend + prev.salesCommissionCost : marketingSpend + salesCommissionCost) +
      (m >= 3 && result[m - 3]
        ? result[m - 3].marketingSpend + result[m - 3].salesCommissionCost
        : marketingSpend + salesCommissionCost);
    const magicNumber =
      m >= 3 && smQuarter > 0 ? Number((netNewArrQuarter / smQuarter).toFixed(2)) : null;

    // Aggregate enabled cash events, SAFE conversions, venture debt drawdowns & service for month m
    const eventsThisMonth = inputs.cashEvents.filter((e) => e.enabled && e.month === m);
    let capitalInjection = 0;
    const preMonthOwnership = currentOwnershipPct;

    // 1) Process non-priced-round inflows/outflows, SAFEs, and new debt tranches first
    for (const evt of eventsThisMonth) {
      const amt = Math.abs(evt.amount);
      if (evt.type === 'outflow') {
        capitalInjection -= amt;
      } else if (evt.type === 'inflow') {
        capitalInjection += amt;
      } else if (evt.type === 'safe') {
        capitalInjection += amt;
        if (amt > 0) {
          pendingSafes.push({
            amount: amt,
            valuationCap: Math.max(0, evt.valuationCap || 0),
            discountPct: Math.min(50, Math.max(0, evt.safeDiscountPct ?? 20)),
          });
        }
      } else if (evt.type === 'debt') {
        capitalInjection += amt;
        if (amt > 0) {
          const termMonths = Math.max(1, Math.round(evt.termMonths ?? 36));
          const ioMonths = Math.min(
            termMonths - 1,
            Math.max(0, Math.round(evt.interestOnlyMonths ?? 6))
          );
          activeDebtTranches.push({
            initialPrincipal: amt,
            principalRemaining: amt,
            startMonth: m,
            monthlyRate: Math.max(0, evt.interestRatePct ?? 11) / 100 / 12,
            termMonths,
            ioMonths,
          });
        }
      }
    }

    // 2) Process priced equity raises, convert SAFEs, and execute VC ESOP option pool refresh
    for (const evt of eventsThisMonth) {
      if (evt.type !== 'raise') continue;
      const amt = Math.abs(evt.amount);
      capitalInjection += amt;
      const preMoney = Math.max(0, evt.preMoneyValuation || 0);

      // Step 2a: Convert pending SAFEs into investor ownership
      if (pendingSafes.length > 0) {
        for (const safe of pendingSafes) {
          const discountedPre =
            preMoney > 0 ? preMoney * (1 - safe.discountPct / 100) : Infinity;
          const conversionCap = safe.valuationCap > 0 ? safe.valuationCap : Infinity;
          const effectiveValuation = Math.min(discountedPre, conversionCap);
          if (Number.isFinite(effectiveValuation) && effectiveValuation > 0) {
            const safeDilution = Math.min(
              0.9,
              safe.amount / (effectiveValuation + safe.amount)
            );
            currentOwnershipPct = currentOwnershipPct * (1 - safeDilution);
            currentEsopPct = currentEsopPct * (1 - safeDilution);
            currentInvestorPct = Math.max(0, 100 - currentOwnershipPct - currentEsopPct);
          }
        }
        pendingSafes = [];
      }

      // Step 2b: Priced round dilution + pre-round ESOP pool top-up
      if (amt > 0 && preMoney > 0) {
        const newInvSharePct = (amt / (preMoney + amt)) * 100;
        const dilutionMult = 1 - newInvSharePct / 100;
        const postRoundEsopTarget = Math.min(30, Math.max(0, evt.esopPoolTargetPct ?? 0));

        const dilutedEsop = currentEsopPct * dilutionMult;
        const nextEsop =
          postRoundEsopTarget > 0 ? Math.max(dilutedEsop, postRoundEsopTarget) : dilutedEsop;
        const remainingForExistingHolders = Math.max(0, 100 - newInvSharePct - nextEsop);
        const preNonEsopTotal = currentOwnershipPct + currentInvestorPct;

        if (preNonEsopTotal > 0) {
          const founderRatio = currentOwnershipPct / preNonEsopTotal;
          currentOwnershipPct = remainingForExistingHolders * founderRatio;
          currentEsopPct = nextEsop;
          currentInvestorPct = Math.max(0, 100 - currentOwnershipPct - currentEsopPct);
        } else {
          currentOwnershipPct = remainingForExistingHolders;
          currentEsopPct = nextEsop;
          currentInvestorPct = newInvSharePct;
        }
      }
    }

    // 3) Compute monthly amortizing debt service across active venture debt tranches
    let debtPrincipalPaid = 0;
    let debtInterestPaid = 0;
    let endingDebtBalance = 0;

    for (const tranche of activeDebtTranches) {
      if (tranche.principalRemaining <= 0.01) continue;
      const elapsed = m - tranche.startMonth;
      if (elapsed >= 1 && elapsed <= tranche.termMonths) {
        const interest = tranche.principalRemaining * tranche.monthlyRate;
        let principalPaid = 0;
        if (elapsed > tranche.ioMonths) {
          const amortMonths = Math.max(1, tranche.termMonths - tranche.ioMonths);
          const r = tranche.monthlyRate;
          const levelPayment =
            r === 0
              ? tranche.initialPrincipal / amortMonths
              : (tranche.initialPrincipal * (r * Math.pow(1 + r, amortMonths))) /
                (Math.pow(1 + r, amortMonths) - 1);
          principalPaid = Math.min(
            tranche.principalRemaining,
            Math.max(0, levelPayment - interest)
          );
          // Clear tiny rounding dust on final payment month
          if (elapsed === tranche.termMonths) {
            principalPaid = tranche.principalRemaining;
          }
        }
        tranche.principalRemaining = Math.max(0, tranche.principalRemaining - principalPaid);
        debtPrincipalPaid += principalPaid;
        debtInterestPaid += interest;
      }
      endingDebtBalance += tranche.principalRemaining;
    }

    const debtService = debtPrincipalPaid + debtInterestPaid;
    const roundDilutionPct = preMonthOwnership - currentOwnershipPct;
    const unconvertedSafeAmount = pendingSafes.reduce((sum, s) => sum + s.amount, 0);

    const netCashFlow = -netCashBurn + capitalInjection - debtService;
    const formulaEndingCash = startingCash + netCashFlow;

    const endingCash =
      override && typeof override.endingCash === 'number'
        ? override.endingCash
        : formulaEndingCash;

    const hasOverride = Boolean(
      override &&
        (override.isActual ||
          typeof override.endingMrr === 'number' ||
          typeof override.totalOpex === 'number' ||
          typeof override.endingCash === 'number')
    );

    result.push({
      monthIndex: m,
      dateLabel,
      shortDateLabel,
      startingCash,
      endingCash,
      baselineEndingCash: formulaEndingCash,
      beginningMrr,
      organicNewMrr,
      gtmPaidNewMrr,
      gtmHireNewMrr,
      newMrr,
      expansionMrr,
      churnedMrr,
      netNewMrr,
      endingMrr,
      usageMrr,
      selfServeEndingMrr,
      enterpriseEndingMrr,
      baselineEndingMrr: formulaEndingMrr,
      arr,
      cashCollected,
      workingCapitalBoost,
      accountsReceivable,
      accountsPayable,
      deferredRevenue,
      badDebtExpense,
      magicNumber,
      arrPerEmployee,
      grossProfit,
      cogs,
      activeHeadcount,
      payrollCost,
      salaryRaiseCostDelta,
      departmentPayroll,
      frozenHiresCount: frozenThisMonth,
      fixedOpex,
      variableOpex,
      marketingSpend,
      salesCommissionCost,
      totalOpex,
      baselineTotalOpex: formulaTotalOpex,
      totalExpenses,
      netBurn,
      netCashBurn,
      capitalInjection,
      debtService,
      debtPrincipalPaid,
      debtInterestPaid,
      endingDebtBalance,
      roundDilutionPct,
      founderOwnershipPct: currentOwnershipPct,
      esopPoolPct: currentEsopPct,
      investorOwnershipPct: currentInvestorPct,
      unconvertedSafeAmount,
      eventsThisMonth,
      netCashFlow: endingCash - startingCash,
      isBreakEven: netBurn <= 0,
      isZeroCash: endingCash <= 0,
      isActual: Boolean(override?.isActual),
      hasOverride,
      override,
      customersEstimate:
        segEnabled && inputs.enterpriseArpu > 0 && inputs.arpu > 0
          ? Math.round(
              selfServeEndingMrr / inputs.arpu + enterpriseEndingMrr / inputs.enterpriseArpu
            )
          : inputs.arpu > 0
          ? Math.round(endingMrr / inputs.arpu)
          : 0,
    });
  }

  return { months: result, resolvedHireStartMonths, frozenHireIds, delayedHireIds };
}

export function runFinancialModel(inputs: ModelInputs): ModelSummary {
  const extendedSim = simulateMonths(inputs, 120, { applyOverrides: true });
  const extendedMonths = extendedSim.months;
  const pureBaselineSim = simulateMonths(inputs, inputs.horizonMonths, {
    applyOverrides: false,
  });

  const months = extendedMonths.slice(0, inputs.horizonMonths).map((m, idx) => ({
    ...m,
    baselineEndingCash: pureBaselineSim.months[idx]?.endingCash ?? m.baselineEndingCash,
    baselineEndingMrr: pureBaselineSim.months[idx]?.endingMrr ?? m.baselineEndingMrr,
    baselineTotalOpex: pureBaselineSim.months[idx]?.baselineTotalOpex ?? m.baselineTotalOpex,
  }));

  // Track which hires triggered inside the displayed model horizon
  const resolvedHireStartMonths: Record<string, number | null> = {};
  for (const hire of inputs.hires) {
    const resolved = extendedSim.resolvedHireStartMonths[hire.id];
    resolvedHireStartMonths[hire.id] =
      resolved !== null && resolved !== undefined && resolved <= inputs.horizonMonths
        ? resolved
        : null;
  }

  // Find zero-cash date (first month cash crosses <= 0 from positive)
  let runwayMonths: number | null = null;
  let zeroCashMonthIndex: number | null = null;
  let zeroCashDateLabel: string | null = null;

  if (inputs.startingCash <= 0) {
    runwayMonths = 0;
    zeroCashMonthIndex = 1;
    zeroCashDateLabel = months[0].dateLabel;
  } else {
    for (const row of extendedMonths) {
      if (row.endingCash <= 0) {
        const prevCash = row.startingCash;
        const cashDrop = prevCash - row.endingCash;
        const fraction = cashDrop > 0 ? Math.max(0, Math.min(1, prevCash / cashDrop)) : 0;
        runwayMonths = row.monthIndex - 1 + fraction;
        zeroCashMonthIndex = row.monthIndex;
        zeroCashDateLabel = row.dateLabel;
        break;
      }
    }
  }

  // Sustainable break-even month
  let breakEvenMonthIndex: number | null = null;
  let breakEvenDateLabel: string | null = null;

  for (let i = 0; i < extendedMonths.length; i++) {
    if (extendedMonths[i].netBurn <= 0) {
      const staysPositiveThroughHorizon = extendedMonths
        .slice(i, Math.max(i + 1, inputs.horizonMonths))
        .every((r) => r.netBurn <= 0);
      if (staysPositiveThroughHorizon) {
        breakEvenMonthIndex = extendedMonths[i].monthIndex;
        breakEvenDateLabel = extendedMonths[i].dateLabel;
        break;
      }
    }
  }

  let peakNetBurn = months[0].netBurn;
  let peakBurnMonthLabel = months[0].dateLabel;
  let lowestCash = months[0].endingCash;
  let lowestCashMonthLabel = months[0].dateLabel;

  for (const row of months) {
    if (row.netBurn > peakNetBurn) {
      peakNetBurn = row.netBurn;
      peakBurnMonthLabel = row.dateLabel;
    }
    if (row.endingCash < lowestCash) {
      lowestCash = row.endingCash;
      lowestCashMonthLabel = row.dateLabel;
    }
  }

  let runwayStatus: ModelSummary['runwayStatus'] = 'long-runway';
  if (runwayMonths === null) {
    runwayStatus = breakEvenMonthIndex !== null ? 'default-alive' : 'long-runway';
  } else if (runwayMonths < 9) {
    runwayStatus = 'critical';
  } else if (runwayMonths < 18) {
    runwayStatus = 'warning';
  } else {
    runwayStatus = 'long-runway';
  }

  const actualRows = months.filter((m) => m.isActual || m.hasOverride);
  const lastActual = actualRows.length > 0 ? actualRows[actualRows.length - 1] : null;
  const actualsLastMonthIndex = lastActual ? lastActual.monthIndex : null;
  const cashVarianceVsPlan = lastActual
    ? lastActual.endingCash - lastActual.baselineEndingCash
    : null;
  const mrrVarianceVsPlan = lastActual
    ? lastActual.endingMrr - lastActual.baselineEndingMrr
    : null;
  const opexVarianceVsPlan = lastActual
    ? lastActual.totalOpex - lastActual.baselineTotalOpex
    : null;
  const totalSalesCommissionsAtHorizon = months.reduce(
    (sum, m) => sum + m.salesCommissionCost,
    0
  );

  // Unit Economics (blended across Self-Serve & Enterprise when segmentation is enabled)
  const lastHorizonMonth = months[months.length - 1];
  const segActive = Boolean(inputs.segmentedRevenueEnabled);
  const entShareRatio = segActive
    ? Math.min(0.95, Math.max(0, (inputs.enterpriseSharePct || 0) / 100))
    : 0;
  const blendedArpu = segActive
    ? inputs.arpu * (1 - entShareRatio) + (inputs.enterpriseArpu || inputs.arpu) * entShareRatio
    : inputs.arpu;
  const blendedMonthlyChurnPct = segActive
    ? inputs.monthlyChurnPct * (1 - entShareRatio) +
      (inputs.enterpriseChurnPct ?? inputs.monthlyChurnPct) * entShareRatio
    : inputs.monthlyChurnPct;

  const month1 = months[0];
  const month1GrossGrowthPct =
    inputs.startingMrr > 0 ? (month1.newMrr / inputs.startingMrr) * 100 : inputs.mrrGrowthRatePct;
  const netMonthlyGrowthPct =
    month1GrossGrowthPct + inputs.expansionRatePct - blendedMonthlyChurnPct;
  const grossMarginRatio = inputs.grossMarginPct / 100;
  const ltvIsCapped = blendedMonthlyChurnPct <= 0;
  const avgLifetimeMonths =
    blendedMonthlyChurnPct > 0 ? 1 / (blendedMonthlyChurnPct / 100) : 60;
  const ltv = blendedArpu * grossMarginRatio * avgLifetimeMonths;
  const monthlyGrossProfitPerCustomer = blendedArpu * grossMarginRatio;
  const cacPaybackMonths =
    monthlyGrossProfitPerCustomer > 0
      ? inputs.cac / monthlyGrossProfitPerCustomer
      : Infinity;
  const ltvCacRatio = inputs.cac > 0 ? ltv / inputs.cac : Infinity;
  const netDollarRetention12mPct =
    Math.pow(1 + (inputs.expansionRatePct - blendedMonthlyChurnPct) / 100, 12) * 100;

  // Year 1 Efficiency metrics
  const year1 = extendedMonths.slice(0, 12);
  const year1NetBurn = year1.reduce((acc, r) => acc + r.netBurn, 0);
  const year1NetNewArr = (year1[year1.length - 1].endingMrr - inputs.startingMrr) * 12;
  const burnMultipleYear1 =
    year1NetNewArr > 0 ? Math.max(0, year1NetBurn / year1NetNewArr) : null;

  const year1EndArr = year1[year1.length - 1].arr;
  const startingArr = inputs.startingMrr * 12;
  const yoyGrowthPct =
    startingArr > 0 ? ((year1EndArr - startingArr) / startingArr) * 100 : 0;
  const year1Revenue = year1.reduce((acc, r) => acc + r.endingMrr, 0);
  const year1OperatingIncome = year1.reduce((acc, r) => acc + -r.netBurn, 0);
  const year1OperatingMarginPct =
    year1Revenue > 0 ? (year1OperatingIncome / year1Revenue) * 100 : 0;
  const ruleOf40Year1Pct = yoyGrowthPct + year1OperatingMarginPct;

  const year1Marketing = year1.reduce((acc, r) => acc + r.marketingSpend, 0);
  const year1GrossNewMrr = year1.reduce((acc, r) => acc + r.newMrr, 0);
  const year1NewCustomers = blendedArpu > 0 ? year1GrossNewMrr / blendedArpu : 0;
  const impliedBlendedCac =
    year1NewCustomers > 0.5 ? year1Marketing / year1NewCustomers : null;

  const startingOwnership = Math.min(100, Math.max(1, inputs.startingFounderOwnershipPct ?? 72));
  const endingFounderOwnershipPct = lastHorizonMonth.founderOwnershipPct;
  const endingEsopPoolPct = lastHorizonMonth.esopPoolPct;
  const endingInvestorOwnershipPct = lastHorizonMonth.investorOwnershipPct;
  const totalDilutionPct = Math.max(0, startingOwnership - endingFounderOwnershipPct);
  const unconvertedSafeAtHorizon = lastHorizonMonth.unconvertedSafeAmount;
  const endingDebtAtHorizon = lastHorizonMonth.endingDebtBalance;
  const totalDebtServiceAtHorizon = months.reduce((sum, m) => sum + m.debtService, 0);

  // Sum 1x liquidation preference across priced equity raises + SAFEs inside horizon
  const totalInvestorPreferenceAmount = inputs.cashEvents
    .filter(
      (e) =>
        e.enabled &&
        (e.type === 'raise' || e.type === 'safe') &&
        e.month <= inputs.horizonMonths
    )
    .reduce((sum, e) => sum + Math.abs(e.amount), 0);

  // Estimate potential dilution overhang on unconverted SAFEs using their valuation caps
  let estimatedOwnershipAfterOverhang = endingFounderOwnershipPct;
  if (unconvertedSafeAtHorizon > 0) {
    const unconvertedSafeEvents = inputs.cashEvents.filter(
      (e) =>
        e.enabled &&
        e.type === 'safe' &&
        e.month <= inputs.horizonMonths &&
        !inputs.cashEvents.some(
          (r) => r.enabled && r.type === 'raise' && r.month >= e.month && r.month <= inputs.horizonMonths
        )
    );
    for (const sEvt of unconvertedSafeEvents) {
      const cap = sEvt.valuationCap || 0;
      if (cap > 0 && sEvt.amount > 0) {
        const share = Math.min(0.9, sEvt.amount / (cap + sEvt.amount));
        estimatedOwnershipAfterOverhang *= 1 - share;
      }
    }
  }
  const estimatedSafeOverhangDilutionPct = Math.max(
    0,
    endingFounderOwnershipPct - estimatedOwnershipAfterOverhang
  );

  const totalCapitalRaised = inputs.cashEvents
    .filter(
      (e) =>
        e.enabled &&
        (e.type === 'raise' || e.type === 'safe' || e.type === 'debt') &&
        e.month <= inputs.horizonMonths
    )
    .reduce((sum, e) => sum + Math.abs(e.amount), 0);

  const startingCustomers =
    segActive && inputs.enterpriseArpu > 0 && inputs.arpu > 0
      ? Math.round(
          (inputs.startingMrr * (1 - entShareRatio)) / inputs.arpu +
            (inputs.startingMrr * entShareRatio) / inputs.enterpriseArpu
        )
      : inputs.arpu > 0
      ? Math.round(inputs.startingMrr / inputs.arpu)
      : 0;

  const year1SmSpend = year1.reduce(
    (sum, r) => sum + r.marketingSpend + r.salesCommissionCost,
    0
  );
  const magicNumberYear1 =
    year1SmSpend > 0 ? Number((year1NetNewArr / year1SmSpend).toFixed(2)) : null;
  const arrPerEmployeeYear1 = Math.round(
    year1EndArr / Math.max(1, year1[year1.length - 1].activeHeadcount)
  );

  const unitEconomics: UnitEconomics = {
    ltv,
    ltvIsCapped,
    cac: inputs.cac,
    ltvCacRatio,
    cacPaybackMonths,
    avgLifetimeMonths,
    netMonthlyGrowthPct,
    netDollarRetention12mPct,
    burnMultipleYear1,
    ruleOf40Year1Pct,
    magicNumberYear1,
    arrPerEmployeeYear1,
    impliedBlendedCac,
    startingCustomers,
    horizonEndCustomers: lastHorizonMonth.customersEstimate,
  };

  return {
    months,
    runwayMonths,
    runwayStatus,
    zeroCashMonthIndex,
    zeroCashDateLabel,
    breakEvenMonthIndex,
    breakEvenDateLabel,
    month1NetBurn: months[0].netBurn,
    peakNetBurn,
    peakBurnMonthLabel,
    lowestCash,
    lowestCashMonthLabel,
    endingCashAtHorizon: lastHorizonMonth.endingCash,
    endingMrrAtHorizon: lastHorizonMonth.endingMrr,
    endingArrAtHorizon: lastHorizonMonth.arr,
    endingHeadcountAtHorizon: lastHorizonMonth.activeHeadcount,
    endingFounderOwnershipPct,
    endingEsopPoolPct,
    endingInvestorOwnershipPct,
    totalInvestorPreferenceAmount,
    totalDilutionPct,
    unconvertedSafeAtHorizon,
    estimatedSafeOverhangDilutionPct,
    endingDebtAtHorizon,
    totalDebtServiceAtHorizon,
    totalCapitalRaised,
    blendedArpu,
    blendedMonthlyChurnPct,
    selfServeMrrAtHorizon: lastHorizonMonth.selfServeEndingMrr,
    enterpriseMrrAtHorizon: lastHorizonMonth.enterpriseEndingMrr,
    resolvedHireStartMonths,
    frozenHireIds: Array.from(extendedSim.frozenHireIds),
    delayedHireIds: Array.from(extendedSim.delayedHireIds),
    actualsLastMonthIndex,
    cashVarianceVsPlan,
    mrrVarianceVsPlan,
    opexVarianceVsPlan,
    totalSalesCommissionsAtHorizon,
    unitEconomics,
  };
}

export interface SensitivityCell {
  growthPct: number;
  churnPct: number;
  runwayMonths: number | null;
  zeroCashDateLabel: string | null;
  zeroCashMonthIndex: number | null;
  breakEvenMonthIndex: number | null;
  breakEvenDateLabel: string | null;
  lowestCash: number;
  endingArrAtHorizon: number;
  isCurrent: boolean;
}

function buildDistinctAxis(current: number, step: number): number[] {
  const cleanCurrent = Math.max(0, Number(current.toFixed(2)));
  const raw = [-2, -1, 0, 1, 2].map((mult) =>
    Number((cleanCurrent + mult * step).toFixed(2))
  );
  if (raw[0] < 0) {
    const shifted = [0, 1, 2, 3, 4].map((idx) =>
      Number((idx * step).toFixed(2))
    );
    if (!shifted.some((v) => Math.abs(v - cleanCurrent) < 0.001)) {
      let nearestIdx = 0;
      let bestDist = Infinity;
      shifted.forEach((v, idx) => {
        const d = Math.abs(v - cleanCurrent);
        if (d < bestDist) {
          bestDist = d;
          nearestIdx = idx;
        }
      });
      shifted[nearestIdx] = cleanCurrent;
      shifted.sort((a, b) => a - b);
    }
    return shifted;
  }
  return raw;
}

export function buildSensitivityMatrix(
  inputs: ModelInputs,
  growthStep = 2.5,
  churnStep = 1.0
): {
  growthAxis: number[];
  churnAxis: number[];
  grid: SensitivityCell[][];
} {
  const growthAxis = buildDistinctAxis(inputs.mrrGrowthRatePct, growthStep);
  const churnAxis = buildDistinctAxis(inputs.monthlyChurnPct, churnStep);

  const currentGrowth = Number(inputs.mrrGrowthRatePct.toFixed(2));
  const currentChurn = Number(inputs.monthlyChurnPct.toFixed(2));

  const grid = churnAxis.map((churnPct) =>
    growthAxis.map((growthPct) => {
      const sim = runFinancialModel({
        ...inputs,
        mrrGrowthRatePct: growthPct,
        monthlyChurnPct: churnPct,
      });
      return {
        growthPct,
        churnPct,
        runwayMonths: sim.runwayMonths,
        zeroCashDateLabel: sim.zeroCashDateLabel,
        zeroCashMonthIndex: sim.zeroCashMonthIndex,
        breakEvenMonthIndex: sim.breakEvenMonthIndex,
        breakEvenDateLabel: sim.breakEvenDateLabel,
        lowestCash: sim.lowestCash,
        endingArrAtHorizon: sim.endingArrAtHorizon,
        isCurrent:
          Math.abs(churnPct - currentChurn) < 0.001 &&
          Math.abs(growthPct - currentGrowth) < 0.001,
      };
    })
  );

  return { growthAxis, churnAxis, grid };
}

export interface BoardCaseResult {
  key: 'downside' | 'base' | 'upside';
  label: string;
  description: string;
  inputs: ModelInputs;
  summary: ModelSummary;
}

export function buildBoardComparison(baseInputs: ModelInputs): {
  downside: BoardCaseResult;
  base: BoardCaseResult;
  upside: BoardCaseResult;
} {
  const stress = baseInputs.boardStress || DEFAULT_BOARD_STRESS;
  const dnGrowth = stress.downsideGrowthDeltaPct;
  const dnChurn = stress.downsideChurnDeltaPct;
  const upGrowth = stress.upsideGrowthDeltaPct;
  const upChurn = stress.upsideChurnDeltaPct;

  const downsideInputs: ModelInputs = {
    ...baseInputs,
    scenarioName: `${baseInputs.scenarioName} (Downside)`,
    mrrGrowthRatePct: Math.max(0, Number((baseInputs.mrrGrowthRatePct + dnGrowth).toFixed(1))),
    monthlyChurnPct: Math.max(0, Number((baseInputs.monthlyChurnPct + dnChurn).toFixed(1))),
    expansionRatePct: Math.max(0, Number((baseInputs.expansionRatePct - 0.5).toFixed(1))),
    annualPrepaySharePct: Math.max(0, baseInputs.annualPrepaySharePct - 10),
  };

  const upsideInputs: ModelInputs = {
    ...baseInputs,
    scenarioName: `${baseInputs.scenarioName} (Upside)`,
    mrrGrowthRatePct: Math.max(0, Number((baseInputs.mrrGrowthRatePct + upGrowth).toFixed(1))),
    monthlyChurnPct: Math.max(0, Number((baseInputs.monthlyChurnPct + upChurn).toFixed(1))),
    expansionRatePct: Number((baseInputs.expansionRatePct + 0.6).toFixed(1)),
    annualPrepaySharePct: Math.min(80, baseInputs.annualPrepaySharePct + 10),
  };

  const fmtSign = (n: number) => `${n >= 0 ? '+' : ''}${n.toFixed(1)}%`;

  return {
    downside: {
      key: 'downside',
      label: 'Downside Case',
      description: `${fmtSign(dnGrowth)} growth · ${fmtSign(dnChurn)} churn`,
      inputs: downsideInputs,
      summary: runFinancialModel(downsideInputs),
    },
    base: {
      key: 'base',
      label: 'Base Plan (Current)',
      description: 'Current active assumptions & actuals',
      inputs: baseInputs,
      summary: runFinancialModel(baseInputs),
    },
    upside: {
      key: 'upside',
      label: 'Upside Case',
      description: `${fmtSign(upGrowth)} growth · ${fmtSign(upChurn)} churn`,
      inputs: upsideInputs,
      summary: runFinancialModel(upsideInputs),
    },
  };
}

export interface CashWaterfallStep {
  id: string;
  label: string;
  amount: number; // signed delta (or absolute level for start/end)
  startY: number;
  endY: number;
  kind: 'total' | 'positive' | 'negative';
}

export function buildCashWaterfall(
  startingCash: number,
  months: MonthlyProjection[]
): CashWaterfallStep[] {
  const sum = (fn: (m: MonthlyProjection) => number) =>
    months.reduce((acc, m) => acc + fn(m), 0);

  const cashCollected = sum((m) => m.cashCollected);
  const cogs = sum((m) => m.cogs);
  const payroll = sum((m) => m.payrollCost);
  const salesCommissions = sum((m) => m.salesCommissionCost);
  const fixedAndVarOpex = sum((m) => m.fixedOpex + m.variableOpex);
  const marketing = sum((m) => m.marketingSpend);
  const raisesAndInflows = sum((m) =>
    m.eventsThisMonth
      .filter((e) => e.type !== 'outflow')
      .reduce((s, e) => s + Math.abs(e.amount), 0)
  );
  const oneOffOutflows = sum((m) =>
    m.eventsThisMonth
      .filter((e) => e.type === 'outflow')
      .reduce((s, e) => s + Math.abs(e.amount), 0)
  );
  const debtServiceTotal = sum((m) => m.debtService);

  const actualEndingCash = months[months.length - 1]?.endingCash ?? startingCash;
  const rawComputedEnding =
    startingCash +
    cashCollected -
    cogs -
    payroll -
    salesCommissions -
    fixedAndVarOpex -
    marketing +
    raisesAndInflows -
    oneOffOutflows -
    debtServiceTotal;
  const overridesDelta = actualEndingCash - rawComputedEnding;

  const steps: CashWaterfallStep[] = [];
  let cursor = startingCash;

  steps.push({
    id: 'start',
    label: 'Start Cash',
    amount: startingCash,
    startY: 0,
    endY: startingCash,
    kind: 'total',
  });

  const pushDelta = (id: string, label: string, delta: number) => {
    const next = cursor + delta;
    steps.push({
      id,
      label,
      amount: delta,
      startY: cursor,
      endY: next,
      kind: delta >= 0 ? 'positive' : 'negative',
    });
    cursor = next;
  };

  pushDelta('collections', '+Cash Collected', cashCollected);
  pushDelta('payroll', '-Loaded Payroll', -payroll);
  if (salesCommissions > 100) {
    pushDelta('commissions', '-Sales Commissions', -salesCommissions);
  }
  pushDelta('opex', '-Fixed/Var OpEx', -fixedAndVarOpex);
  pushDelta('marketing', '-Marketing S&M', -marketing);
  if (cogs > 100) {
    pushDelta('cogs', '-COGS', -cogs);
  }
  if (raisesAndInflows > 0) {
    pushDelta('inflows', '+Capital & Inflows', raisesAndInflows);
  }
  if (debtServiceTotal > 0) {
    pushDelta('debt-service', '-Debt Service', -debtServiceTotal);
  }
  if (oneOffOutflows > 0) {
    pushDelta('outflows', '-One-Off Outflows', -oneOffOutflows);
  }
  if (Math.abs(overridesDelta) >= 100) {
    pushDelta('actuals-adj', 'Actuals Variance', overridesDelta);
  }

  steps.push({
    id: 'end',
    label: `M${months.length} End Cash`,
    amount: actualEndingCash,
    startY: 0,
    endY: actualEndingCash,
    kind: 'total',
  });

  return steps;
}

export interface RaiseSizingResult {
  recommendedRaiseAmount: number;
  isAlreadyFunded: boolean;
  resultingRunwayMonths: number | null;
  resultingLowestCash: number;
  dilutionPct: number;
  postMoneyValuation: number;
  postRaiseFounderOwnershipPct: number;
}

export function calculateRaiseSizing(
  inputs: ModelInputs,
  raiseMonth: number,
  targetRunwayMonths: number,
  minCashBuffer: number,
  preMoneyValuation: number
): RaiseSizingResult {
  const safeMonth = Math.max(1, Math.min(inputs.horizonMonths, Math.round(raiseMonth)));
  const testWithRaise = (amount: number): ModelSummary => {
    if (amount <= 0) return runFinancialModel(inputs);
    return runFinancialModel({
      ...inputs,
      cashEvents: [
        ...inputs.cashEvents,
        {
          id: '__raise_sizer_probe__',
          label: 'Sized Raise Probe',
          type: 'raise',
          amount,
          preMoneyValuation,
          month: safeMonth,
          enabled: true,
        },
      ],
    });
  };

  const baselineSim = testWithRaise(0);
  const meetsGoal = (sim: ModelSummary) => {
    const runwayOk =
      sim.runwayMonths === null || sim.runwayMonths >= targetRunwayMonths;
    const bufferOk = sim.lowestCash >= minCashBuffer;
    return runwayOk && bufferOk;
  };

  if (meetsGoal(baselineSim)) {
    const startingOwnership = baselineSim.endingFounderOwnershipPct;
    return {
      recommendedRaiseAmount: 0,
      isAlreadyFunded: true,
      resultingRunwayMonths: baselineSim.runwayMonths,
      resultingLowestCash: baselineSim.lowestCash,
      dilutionPct: 0,
      postMoneyValuation: preMoneyValuation,
      postRaiseFounderOwnershipPct: startingOwnership,
    };
  }

  let low = 0;
  let high = 25000000;
  for (let i = 0; i < 28; i++) {
    const mid = (low + high) / 2;
    const sim = testWithRaise(mid);
    if (meetsGoal(sim)) {
      high = mid;
    } else {
      low = mid;
    }
  }

  const roundedAmount = Math.ceil(high / 25000) * 25000;
  const finalSim = testWithRaise(roundedAmount);
  const postMoneyValuation = preMoneyValuation + roundedAmount;
  const dilutionPct =
    postMoneyValuation > 0 ? (roundedAmount / postMoneyValuation) * 100 : 0;

  return {
    recommendedRaiseAmount: roundedAmount,
    isAlreadyFunded: false,
    resultingRunwayMonths: finalSim.runwayMonths,
    resultingLowestCash: finalSim.lowestCash,
    dilutionPct,
    postMoneyValuation,
    postRaiseFounderOwnershipPct: finalSim.endingFounderOwnershipPct,
  };
}

export function exportLedgerCsv(inputs: ModelInputs, summary: ModelSummary): string {
  const headers = [
    'Month #',
    'Date',
    'Status',
    'Headcount',
    'Beginning MRR',
    'Organic New MRR',
    'GTM Paid & Hire MRR',
    'Expansion MRR',
    'Churned MRR',
    'Ending MRR',
    'ARR',
    'Cash Collected',
    'Prepay Timing Delta',
    'Gross Profit',
    'Accounts Receivable',
    'Accounts Payable',
    'Deferred Revenue',
    'Bad Debt Expense',
    'Magic Number',
    'ARR per Employee',
    'Payroll Cost',
    'Sales Commissions',
    'Fixed + Var OpEx',
    'Marketing Spend',
    'Total OpEx',
    'Operating Net Burn',
    'Cash Net Burn',
    'Capital Events',
    'Debt Service',
    'Ending Debt Balance',
    'Founder Ownership %',
    'Starting Cash',
    'Ending Cash',
  ];

  const rows = summary.months.map((m) => [
    m.monthIndex,
    m.dateLabel,
    m.isActual ? 'Actual' : m.hasOverride ? 'Edited' : 'Forecast',
    m.activeHeadcount,
    m.beginningMrr.toFixed(0),
    m.organicNewMrr.toFixed(0),
    (m.gtmPaidNewMrr + m.gtmHireNewMrr).toFixed(0),
    m.expansionMrr.toFixed(0),
    m.churnedMrr.toFixed(0),
    m.endingMrr.toFixed(0),
    m.arr.toFixed(0),
    m.cashCollected.toFixed(0),
    m.workingCapitalBoost.toFixed(0),
    m.grossProfit.toFixed(0),
    m.accountsReceivable.toFixed(0),
    m.accountsPayable.toFixed(0),
    m.deferredRevenue.toFixed(0),
    m.badDebtExpense.toFixed(0),
    m.magicNumber !== null ? m.magicNumber.toFixed(2) : '—',
    m.arrPerEmployee.toFixed(0),
    m.payrollCost.toFixed(0),
    m.salesCommissionCost.toFixed(0),
    (m.fixedOpex + m.variableOpex).toFixed(0),
    m.marketingSpend.toFixed(0),
    m.totalOpex.toFixed(0),
    m.netBurn.toFixed(0),
    m.netCashBurn.toFixed(0),
    m.capitalInjection.toFixed(0),
    m.debtService.toFixed(0),
    m.endingDebtBalance.toFixed(0),
    m.founderOwnershipPct.toFixed(1),
    m.startingCash.toFixed(0),
    m.endingCash.toFixed(0),
  ]);

  const metaComment = `# Scenario: ${inputs.scenarioName} | Starting Cash: $${inputs.startingCash} | Starting Ownership: ${inputs.startingFounderOwnershipPct}% | Organic Growth: ${inputs.mrrGrowthRatePct}% | Churn: ${inputs.monthlyChurnPct}%`;
  return [metaComment, headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sampleNormal(rng: () => number): number {
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function quantile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

/**
 * Runs a seeded Monte Carlo simulation over the planning horizon using
 * AR(1) autocorrelated monthly shocks on organic MRR growth and churn.
 */
export function runMonteCarloSimulation(
  inputs: ModelInputs,
  options?: {
    trials?: number;
    growthStdDevPct?: number;
    churnStdDevPct?: number;
    seed?: number;
  }
): MonteCarloResult {
  const trials = options?.trials ?? 240;
  const growthStdDevPct = options?.growthStdDevPct ?? 2.4;
  const churnStdDevPct = options?.churnStdDevPct ?? 1.0;
  const seed = options?.seed ?? 1337;
  const horizon = inputs.horizonMonths;

  const rng = mulberry32(seed);
  const cashByMonth: number[][] = Array.from({ length: horizon }, () => []);
  const mrrByMonth: number[][] = Array.from({ length: horizon }, () => []);
  const survivalCounts = new Array<number>(horizon).fill(0);
  const runwaySamples: number[] = [];
  let survivedHorizonCount = 0;
  let defaultAliveCount = 0;

  const rho = 0.55;
  const innovationScale = Math.sqrt(1 - rho * rho);

  for (let t = 0; t < trials; t++) {
    const growthShocks = new Array<number>(horizon);
    const churnShocks = new Array<number>(horizon);
    let gState = sampleNormal(rng);
    let cState = sampleNormal(rng);

    for (let m = 0; m < horizon; m++) {
      gState = rho * gState + innovationScale * sampleNormal(rng);
      cState = rho * cState + innovationScale * sampleNormal(rng);
      growthShocks[m] = gState * growthStdDevPct;
      churnShocks[m] = cState * churnStdDevPct;
    }

    const sim = simulateMonths(inputs, horizon, {
      applyOverrides: true,
      growthShocks,
      churnShocks,
    });

    let zeroCashMonth: number | null = null;
    for (let m = 0; m < horizon; m++) {
      const row = sim.months[m];
      cashByMonth[m].push(row.endingCash);
      mrrByMonth[m].push(row.endingMrr);
      if (row.endingCash > 0 && zeroCashMonth === null) {
        survivalCounts[m]++;
      }
      if (row.endingCash <= 0 && zeroCashMonth === null) {
        const drop = row.startingCash - row.endingCash;
        const frac = drop > 0 ? Math.max(0, Math.min(1, row.startingCash / drop)) : 0;
        zeroCashMonth = row.monthIndex - 1 + frac;
      }
    }

    if (zeroCashMonth === null) {
      survivedHorizonCount++;
      runwaySamples.push(Infinity);
      // Check if sustainable break-even reached by end of horizon
      const lastThreeAvgBurn =
        sim.months.slice(-3).reduce((acc, r) => acc + r.netBurn, 0) /
        Math.max(1, Math.min(3, sim.months.length));
      if (lastThreeAvgBurn <= 0) {
        defaultAliveCount++;
      }
    } else {
      runwaySamples.push(zeroCashMonth);
    }
  }

  const bands: MonteCarloMonthBand[] = [];
  for (let m = 0; m < horizon; m++) {
    const sortedCash = [...cashByMonth[m]].sort((a, b) => a - b);
    const sortedMrr = [...mrrByMonth[m]].sort((a, b) => a - b);
    const { full: dateLabel, short: shortDateLabel } = formatMonthYear(
      inputs.startYear,
      inputs.startMonth,
      m
    );
    bands.push({
      monthIndex: m + 1,
      dateLabel,
      shortDateLabel,
      p10Cash: quantile(sortedCash, 0.1),
      p25Cash: quantile(sortedCash, 0.25),
      p50Cash: quantile(sortedCash, 0.5),
      p75Cash: quantile(sortedCash, 0.75),
      p90Cash: quantile(sortedCash, 0.9),
      p10Mrr: quantile(sortedMrr, 0.1),
      p50Mrr: quantile(sortedMrr, 0.5),
      p90Mrr: quantile(sortedMrr, 0.9),
      survivalRatePct: (survivalCounts[m] / trials) * 100,
    });
  }

  const sortedRunways = [...runwaySamples].sort((a, b) => a - b);
  const rawP10Runway = quantile(sortedRunways, 0.1);
  const rawP50Runway = quantile(sortedRunways, 0.5);
  const rawP90Runway = quantile(sortedRunways, 0.9);
  const lastBand = bands[bands.length - 1];

  return {
    trials,
    growthStdDevPct,
    churnStdDevPct,
    survivalProbabilityPct: (survivedHorizonCount / trials) * 100,
    defaultAliveProbabilityPct: (defaultAliveCount / trials) * 100,
    p10RunwayMonths: Number.isFinite(rawP10Runway) ? rawP10Runway : null,
    p50RunwayMonths: Number.isFinite(rawP50Runway) ? rawP50Runway : null,
    p90RunwayMonths: Number.isFinite(rawP90Runway) ? rawP90Runway : null,
    p10EndingCash: lastBand?.p10Cash ?? 0,
    p50EndingCash: lastBand?.p50Cash ?? 0,
    p90EndingCash: lastBand?.p90Cash ?? 0,
    p10EndingArr: (lastBand?.p10Mrr ?? 0) * 12,
    p50EndingArr: (lastBand?.p50Mrr ?? 0) * 12,
    p90EndingArr: (lastBand?.p90Mrr ?? 0) * 12,
    bands,
  };
}

/**
 * Solves for exact single-lever changes required to achieve Default Alive status
 * (runwayMonths === null and sustainable break-even reached within model horizon/120 mo).
 */
export function solveDefaultAlive(inputs: ModelInputs): DefaultAliveSolverResult {
  const base = runFinancialModel(inputs);
  const isDefaultAlive = (s: ModelSummary) =>
    s.runwayMonths === null && s.breakEvenMonthIndex !== null;

  if (isDefaultAlive(base)) {
    return {
      isAlreadyDefaultAlive: true,
      growthNeededPct: null,
      growthDeltaPct: null,
      churnNeededPct: null,
      churnDeltaPct: null,
      opexCutNeededPct: null,
      opexMonthlySavings: null,
      bridgeCashNeeded: null,
    };
  }

  // 1) Solve for organic MRR growth rate needed
  let growthNeededPct: number | null = null;
  let growthDeltaPct: number | null = null;
  const maxGrowthTest = 40;
  if (isDefaultAlive(runFinancialModel({ ...inputs, mrrGrowthRatePct: maxGrowthTest }))) {
    let lo = inputs.mrrGrowthRatePct;
    let hi = maxGrowthTest;
    for (let i = 0; i < 22; i++) {
      const mid = (lo + hi) / 2;
      if (isDefaultAlive(runFinancialModel({ ...inputs, mrrGrowthRatePct: mid }))) {
        hi = mid;
      } else {
        lo = mid;
      }
    }
    growthNeededPct = Number(Math.ceil(hi * 10) / 10);
    growthDeltaPct = Number((growthNeededPct - inputs.mrrGrowthRatePct).toFixed(1));
  }

  // 2) Solve for churn reduction needed
  let churnNeededPct: number | null = null;
  let churnDeltaPct: number | null = null;
  if (isDefaultAlive(runFinancialModel({ ...inputs, monthlyChurnPct: 0 }))) {
    let lo = 0;
    let hi = inputs.monthlyChurnPct;
    for (let i = 0; i < 22; i++) {
      const mid = (lo + hi) / 2;
      if (isDefaultAlive(runFinancialModel({ ...inputs, monthlyChurnPct: mid }))) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    churnNeededPct = Number(Math.floor(lo * 10) / 10);
    churnDeltaPct = Number((churnNeededPct - inputs.monthlyChurnPct).toFixed(1));
  }

  // 3) Solve for non-payroll OpEx & S&M reduction % needed
  let opexCutNeededPct: number | null = null;
  let opexMonthlySavings: number | null = null;
  const scaleOpex = (cutPct: number): ModelInputs => {
    const mult = Math.max(0, 1 - cutPct / 100);
    return {
      ...inputs,
      baseMonthlyOpex: Math.round(inputs.baseMonthlyOpex * mult),
      variableOpexPerHead: Math.round(inputs.variableOpexPerHead * mult),
      monthlyMarketingSpend: Math.round(inputs.monthlyMarketingSpend * mult),
      marketingPctOfMrr: Number((inputs.marketingPctOfMrr * mult).toFixed(2)),
    };
  };
  if (isDefaultAlive(runFinancialModel(scaleOpex(85)))) {
    let lo = 0;
    let hi = 85;
    for (let i = 0; i < 20; i++) {
      const mid = (lo + hi) / 2;
      if (isDefaultAlive(runFinancialModel(scaleOpex(mid)))) {
        hi = mid;
      } else {
        lo = mid;
      }
    }
    opexCutNeededPct = Math.ceil(hi);
    const cutInputs = scaleOpex(opexCutNeededPct);
    opexMonthlySavings =
      inputs.baseMonthlyOpex -
      cutInputs.baseMonthlyOpex +
      (inputs.monthlyMarketingSpend - cutInputs.monthlyMarketingSpend);
  }

  // 4) Solve for minimum cash bridge needed (added to startingCash)
  let bridgeCashNeeded: number | null = null;
  const maxBridge = 15000000;
  if (
    isDefaultAlive(
      runFinancialModel({ ...inputs, startingCash: inputs.startingCash + maxBridge })
    )
  ) {
    let lo = 0;
    let hi = maxBridge;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (
        isDefaultAlive(
          runFinancialModel({ ...inputs, startingCash: inputs.startingCash + mid })
        )
      ) {
        hi = mid;
      } else {
        lo = mid;
      }
    }
    bridgeCashNeeded = Math.ceil(hi / 25000) * 25000;
  }

  return {
    isAlreadyDefaultAlive: false,
    growthNeededPct,
    growthDeltaPct,
    churnNeededPct,
    churnDeltaPct,
    opexCutNeededPct,
    opexMonthlySavings,
    bridgeCashNeeded,
  };
}

/**
 * Computes stakeholder exit payouts across standard acquisition valuations
 * modeling senior venture debt payoff and 1x non-participating investor preference.
 */
export function buildExitWaterfall(
  summary: ModelSummary,
  customValuation?: number
): ExitWaterfallRow[] {
  const defaultValuations = [25000000, 50000000, 100000000, 250000000];
  const valuations =
    customValuation && customValuation > 0 && !defaultValuations.includes(customValuation)
      ? [...defaultValuations, customValuation].sort((a, b) => a - b)
      : defaultValuations;

  const debtPayoff = Math.max(0, summary.endingDebtAtHorizon);
  const founderPct = Math.max(0, summary.endingFounderOwnershipPct) / 100;
  const esopPct = Math.max(0, summary.endingEsopPoolPct) / 100;
  const investorPct = Math.max(0, summary.endingInvestorOwnershipPct) / 100;
  const pref = Math.max(0, summary.totalInvestorPreferenceAmount);

  return valuations.map((exitValuation) => {
    const equityProceeds = Math.max(0, exitValuation - debtPayoff);
    const proRataInvestor = equityProceeds * investorPct;
    const investorPreferenceUsed = pref > 0 && pref > proRataInvestor;

    let investorsPayout = 0;
    let foundersPayout = 0;
    let esopPayout = 0;

    if (investorPreferenceUsed) {
      investorsPayout = Math.min(equityProceeds, pref);
      const residual = Math.max(0, equityProceeds - investorsPayout);
      const nonInvTotal = founderPct + esopPct;
      if (nonInvTotal > 0) {
        foundersPayout = residual * (founderPct / nonInvTotal);
        esopPayout = residual * (esopPct / nonInvTotal);
      }
    } else {
      investorsPayout = proRataInvestor;
      foundersPayout = equityProceeds * founderPct;
      esopPayout = equityProceeds * esopPct;
    }

    return {
      exitValuation,
      debtPayoff,
      equityProceeds,
      investorPreferenceUsed,
      foundersPayout,
      esopPayout,
      investorsPayout,
      founderShareOfProceedsPct:
        equityProceeds > 0 ? (foundersPayout / equityProceeds) * 100 : 0,
    };
  });
}

/**
 * Generates a ready-to-send Markdown Investor Update memo from live model metrics.
 */
export function generateInvestorUpdateMarkdown(
  inputs: ModelInputs,
  summary: ModelSummary,
  survivalProbabilityPct?: number
): string {
  const startLabel = formatMonthYear(inputs.startYear, inputs.startMonth, 0).full;
  const endLabel =
    summary.months[summary.months.length - 1]?.dateLabel ||
    formatMonthYear(inputs.startYear, inputs.startMonth, inputs.horizonMonths - 1).full;
  const m12 = summary.months[Math.min(11, summary.months.length - 1)];
  const ue = summary.unitEconomics;

  const runwayLine =
    summary.runwayMonths === null
      ? `Default Alive (Break-even Month ${summary.breakEvenMonthIndex}, ${summary.breakEvenDateLabel})`
      : `${summary.runwayMonths.toFixed(1)} months (Zero-cash projected ${summary.zeroCashDateLabel})`;

  const lines: string[] = [
    `# ${inputs.scenarioName} — Investor & Board Update`,
    `**Planning Horizon:** ${startLabel} – ${endLabel} (${inputs.horizonMonths} months)`,
    '',
    '## TL;DR & Runway',
    `- **Cash Balance (Start → M${inputs.horizonMonths}):** ${formatCurrency(inputs.startingCash)} → ${formatCurrency(summary.endingCashAtHorizon)}`,
    `- **Runway Status:** ${runwayLine}`,
    ...(typeof survivalProbabilityPct === 'number'
      ? [`- **Monte Carlo Survival Odds:** ${survivalProbabilityPct.toFixed(0)}% across 240 simulations`]
      : []),
    `- **Month 1 / Peak Net Burn:** ${formatCurrency(summary.month1NetBurn)}/mo (Peak ${formatCurrency(summary.peakNetBurn)}/mo in ${summary.peakBurnMonthLabel})`,
    '',
    '## Revenue & Unit Economics',
    `- **MRR / ARR Trajectory:** ${formatCurrency(inputs.startingMrr)} MRR → ${formatCurrency(m12.arr)} Year-1 ARR → ${formatCurrency(summary.endingArrAtHorizon)} M${inputs.horizonMonths} ARR`,
    ...(inputs.segmentedRevenueEnabled
      ? [
          `- **Segment Mix at M${inputs.horizonMonths}:** Self-Serve ${formatCurrency(summary.selfServeMrrAtHorizon)} MRR · Enterprise ${formatCurrency(summary.enterpriseMrrAtHorizon)} MRR (${inputs.enterpriseSalesCycleMonths}m sales lag)`,
        ]
      : []),
    `- **Efficiency:** LTV:CAC ${Number.isFinite(ue.ltvCacRatio) ? `${ue.ltvCacRatio.toFixed(1)}x` : '∞'} · CAC Payback ${Number.isFinite(ue.cacPaybackMonths) ? `${ue.cacPaybackMonths.toFixed(1)} mo` : '—'} · 12m NRR ${ue.netDollarRetention12mPct.toFixed(0)}%`,
    ...(ue.burnMultipleYear1 !== null
      ? [`- **Year 1 Capital Efficiency:** Burn Multiple ${ue.burnMultipleYear1.toFixed(2)}x · Rule of 40 ${ue.ruleOf40Year1Pct.toFixed(0)}%`]
      : []),
  ];

  if (summary.actualsLastMonthIndex !== null) {
    lines.push(
      '',
      '## Actuals vs. Plan Variance',
      `- **Closed Actuals Through:** Month ${summary.actualsLastMonthIndex}`,
      ...(summary.mrrVarianceVsPlan !== null
        ? [`- **MRR Variance vs. Plan:** ${formatSignedCurrency(summary.mrrVarianceVsPlan)}`]
        : []),
      ...(summary.opexVarianceVsPlan !== null
        ? [`- **OpEx Variance vs. Plan:** ${formatSignedCurrency(summary.opexVarianceVsPlan)}`]
        : []),
      ...(summary.cashVarianceVsPlan !== null
        ? [`- **Cash Variance vs. Plan:** ${formatSignedCurrency(summary.cashVarianceVsPlan)}`]
        : [])
    );
  }

  const activeEvents = inputs.cashEvents
    .filter((e) => e.enabled && e.month <= inputs.horizonMonths)
    .sort((a, b) => a.month - b.month);

  lines.push(
    '',
    '## Capitalization & Team',
    `- **Cap Table at M${inputs.horizonMonths}:** Founders ${summary.endingFounderOwnershipPct.toFixed(1)}% · ESOP Pool ${summary.endingEsopPoolPct.toFixed(1)}% · Investors ${summary.endingInvestorOwnershipPct.toFixed(1)}%`,
    ...(summary.endingDebtAtHorizon > 0
      ? [`- **Venture Debt Balance at M${inputs.horizonMonths}:** ${formatCurrency(summary.endingDebtAtHorizon)}`]
      : []),
    `- **Headcount Plan:** ${summary.months[0].activeHeadcount} active today → ${summary.endingHeadcountAtHorizon} by Month ${inputs.horizonMonths} (${inputs.annualSalaryRaisePct}% annual raises, ${inputs.salesCommissionPct}% New ARR commissions)`,
    ...(activeEvents.length > 0
      ? [
          `- **Key Capital Events:** ${activeEvents
            .map((e) => `${e.label} (${e.type === 'outflow' ? '-' : '+'}${formatCurrency(e.amount, true)} @ M${e.month})`)
            .join('; ')}`,
        ]
      : [])
  );

  return lines.join('\n');
}

/**
 * Computes a rolling re-forecast by calibrating forward organic growth & OpEx run-rate
 * from closed actuals vs. the unadjusted formula plan.
 */
export function computeRollingReforecast(
  inputs: ModelInputs,
  summary: ModelSummary
): RollingReforecastResult {
  const purePlanSummary = runFinancialModel({
    ...inputs,
    monthOverrides: {},
  });

  const closedMonths = summary.months.filter((m) => m.isActual || m.hasOverride);
  const lastClosed = closedMonths.length > 0 ? closedMonths[closedMonths.length - 1] : null;

  let trailingImpliedOrganicGrowthPct: number | null = null;
  if (closedMonths.length >= 2) {
    const first = closedMonths[0];
    const last = closedMonths[closedMonths.length - 1];
    const span = last.monthIndex - first.monthIndex;
    if (span > 0 && first.endingMrr > 0 && last.endingMrr > 0) {
      const impliedNetPct = (Math.pow(last.endingMrr / first.endingMrr, 1 / span) - 1) * 100;
      const gtmAvgContributionPct =
        closedMonths.reduce(
          (acc, m) =>
            acc +
            (m.beginningMrr > 0
              ? ((m.gtmPaidNewMrr + m.gtmHireNewMrr) / m.beginningMrr) * 100
              : 0),
          0
        ) / closedMonths.length;
      const estOrganic =
        impliedNetPct +
        summary.blendedMonthlyChurnPct -
        inputs.expansionRatePct -
        gtmAvgContributionPct;
      trailingImpliedOrganicGrowthPct = Math.max(0, Number(estOrganic.toFixed(1)));
    }
  } else if (closedMonths.length === 1 && inputs.startingMrr > 0) {
    const only = closedMonths[0];
    if (only.endingMrr > 0) {
      const impliedNetPct =
        (Math.pow(only.endingMrr / inputs.startingMrr, 1 / only.monthIndex) - 1) * 100;
      const gtmPct =
        only.beginningMrr > 0
          ? ((only.gtmPaidNewMrr + only.gtmHireNewMrr) / only.beginningMrr) * 100
          : 0;
      const estOrganic =
        impliedNetPct + summary.blendedMonthlyChurnPct - inputs.expansionRatePct - gtmPct;
      trailingImpliedOrganicGrowthPct = Math.max(0, Number(estOrganic.toFixed(1)));
    }
  }

  let trailingOpexRatio: number | null = null;
  const opexClosed = closedMonths.filter((m) => m.baselineTotalOpex > 0);
  if (opexClosed.length > 0) {
    const sumActualOpex = opexClosed.reduce((acc, m) => acc + m.totalOpex, 0);
    const sumPlanOpex = opexClosed.reduce((acc, m) => acc + m.baselineTotalOpex, 0);
    if (sumPlanOpex > 0) {
      trailingOpexRatio = Number((sumActualOpex / sumPlanOpex).toFixed(3));
    }
  }

  const recommendedGrowthPct =
    trailingImpliedOrganicGrowthPct !== null
      ? Number(((inputs.mrrGrowthRatePct + trailingImpliedOrganicGrowthPct) / 2).toFixed(1))
      : inputs.mrrGrowthRatePct;

  const opexMultiplier =
    trailingOpexRatio !== null ? Math.min(1.5, Math.max(0.7, trailingOpexRatio)) : 1;
  const recommendedBaseOpex = Math.round((inputs.baseMonthlyOpex * opexMultiplier) / 250) * 250;
  const recommendedMarketingFloor =
    Math.round((inputs.monthlyMarketingSpend * opexMultiplier) / 250) * 250;

  const reforecastSim = runFinancialModel({
    ...inputs,
    mrrGrowthRatePct: recommendedGrowthPct,
    baseMonthlyOpex: recommendedBaseOpex,
    monthlyMarketingSpend: recommendedMarketingFloor,
  });

  return {
    closedMonthsCount: closedMonths.length,
    lastClosedMonthIndex: lastClosed ? lastClosed.monthIndex : null,
    trailingImpliedOrganicGrowthPct,
    trailingOpexRatio,
    recommendedGrowthPct,
    recommendedBaseOpex,
    recommendedMarketingFloor,
    originalPlanRunwayMonths: purePlanSummary.runwayMonths,
    originalPlanEndingArr: purePlanSummary.endingArrAtHorizon,
    originalPlanEndingCash: purePlanSummary.endingCashAtHorizon,
    reforecastRunwayMonths: reforecastSim.runwayMonths,
    reforecastBreakEvenMonth: reforecastSim.breakEvenMonthIndex,
    reforecastEndingArr: reforecastSim.endingArrAtHorizon,
    reforecastEndingCash: reforecastSim.endingCashAtHorizon,
  };
}

/**
 * Aggregates monthly projections into Annual (12-mo) or Quarterly (3-mo) P&L rollup rows.
 */
export function buildPeriodPnlRollup(
  inputs: ModelInputs,
  months: MonthlyProjection[],
  granularity: 'annual' | 'quarterly'
): PeriodPnlRow[] {
  const chunkSize = granularity === 'annual' ? 12 : 3;
  const rows: PeriodPnlRow[] = [];

  for (let startIdx = 0; startIdx < months.length; startIdx += chunkSize) {
    const slice = months.slice(startIdx, startIdx + chunkSize);
    if (slice.length === 0) continue;

    const periodIndex = Math.floor(startIdx / chunkSize) + 1;
    const first = slice[0];
    const last = slice[slice.length - 1];
    const startYearLabel = inputs.startYear + Math.floor((inputs.startMonth - 1 + startIdx) / 12);
    const label =
      granularity === 'annual'
        ? `Year ${periodIndex} (${startYearLabel})`
        : `Q${((periodIndex - 1) % 4) + 1} ${startYearLabel}`;

    const sum = (fn: (m: MonthlyProjection) => number) =>
      slice.reduce((acc, m) => acc + fn(m), 0);

    const recognizedRevenue = sum((m) => m.endingMrr);
    const badDebtExpense = sum((m) => m.badDebtExpense || 0);
    const netRevenue = Math.max(0, recognizedRevenue - badDebtExpense);
    const cogs = sum((m) => m.cogs);
    const grossProfit = sum((m) => m.grossProfit);
    const grossMarginPct = recognizedRevenue > 0 ? (grossProfit / recognizedRevenue) * 100 : 0;

    const payrollCost = sum((m) => m.payrollCost);
    const salesCommissionCost = sum((m) => m.salesCommissionCost);
    const marketingSpend = sum((m) => m.marketingSpend);
    const fixedAndVarOpex = sum((m) => m.fixedOpex + m.variableOpex);
    const totalOpex = sum((m) => m.totalOpex);
    const ebitda = grossProfit - totalOpex;
    const ebitdaMarginPct = recognizedRevenue > 0 ? (ebitda / recognizedRevenue) * 100 : 0;
    const debtInterestPaid = sum((m) => m.debtInterestPaid);
    const netIncome = ebitda - debtInterestPaid;
    const cashCollected = sum((m) => m.cashCollected);
    const capitalInjection = sum((m) => m.capitalInjection);

    const endingArr = last.arr;
    const endingHeadcount = last.activeHeadcount;
    const arrPerEmployee = endingArr / Math.max(1, endingHeadcount);

    let yoyArrGrowthPct: number | null = null;
    if (granularity === 'annual') {
      const priorArr =
        rows.length > 0 ? rows[rows.length - 1].endingArr : inputs.startingMrr * 12;
      if (priorArr > 0) {
        yoyArrGrowthPct = ((endingArr - priorArr) / priorArr) * 100;
      }
    } else if (rows.length >= 4) {
      const priorArr = rows[rows.length - 4].endingArr;
      if (priorArr > 0) {
        yoyArrGrowthPct = ((endingArr - priorArr) / priorArr) * 100;
      }
    }

    const ruleOf40Pct =
      yoyArrGrowthPct !== null ? yoyArrGrowthPct + ebitdaMarginPct : null;

    rows.push({
      key: `${granularity}-${periodIndex}`,
      label,
      periodIndex,
      monthStart: first.monthIndex,
      monthEnd: last.monthIndex,
      monthsCount: slice.length,
      recognizedRevenue,
      badDebtExpense,
      netRevenue,
      cogs,
      grossProfit,
      grossMarginPct,
      payrollCost,
      salesCommissionCost,
      marketingSpend,
      fixedAndVarOpex,
      totalOpex,
      ebitda,
      ebitdaMarginPct,
      debtInterestPaid,
      netIncome,
      cashCollected,
      capitalInjection,
      endingCash: last.endingCash,
      endingMrr: last.endingMrr,
      endingArr,
      yoyArrGrowthPct,
      endingHeadcount,
      arrPerEmployee,
      ruleOf40Pct,
    });
  }

  return rows;
}

/**
 * Exports Annual or Quarterly P&L Rollup rows as a transposed spreadsheet-friendly CSV.
 */
export function exportPnlRollupCsv(
  rows: PeriodPnlRow[],
  granularity: 'annual' | 'quarterly'
): string {
  const headers = ['Line Item', ...rows.map((r) => r.label)];
  const makeRow = (label: string, fn: (r: PeriodPnlRow) => string) =>
    [label, ...rows.map(fn)].join(',');

  const lines = [
    headers.join(','),
    makeRow('Months Included', (r) => `M${r.monthStart}-M${r.monthEnd}`),
    makeRow('Recognized Revenue (MRR)', (r) => r.recognizedRevenue.toFixed(0)),
    makeRow('Bad Debt / Delinquency', (r) => (-r.badDebtExpense).toFixed(0)),
    makeRow('Net Revenue', (r) => r.netRevenue.toFixed(0)),
    makeRow('COGS', (r) => (-r.cogs).toFixed(0)),
    makeRow('Gross Profit', (r) => r.grossProfit.toFixed(0)),
    makeRow('Gross Margin (%)', (r) => r.grossMarginPct.toFixed(1)),
    makeRow('Payroll & Burden', (r) => (-r.payrollCost).toFixed(0)),
    makeRow('Sales Commissions', (r) => (-r.salesCommissionCost).toFixed(0)),
    makeRow('Marketing S&M', (r) => (-r.marketingSpend).toFixed(0)),
    makeRow('Fixed & Variable OpEx', (r) => (-r.fixedAndVarOpex).toFixed(0)),
    makeRow('Total OpEx', (r) => (-r.totalOpex).toFixed(0)),
    makeRow('EBITDA (Operating Income)', (r) => r.ebitda.toFixed(0)),
    makeRow('EBITDA Margin (%)', (r) => r.ebitdaMarginPct.toFixed(1)),
    makeRow('Debt Interest', (r) => (-r.debtInterestPaid).toFixed(0)),
    makeRow('Net Income', (r) => r.netIncome.toFixed(0)),
    makeRow('Cash Collected', (r) => r.cashCollected.toFixed(0)),
    makeRow('Capital Injections / Events', (r) => r.capitalInjection.toFixed(0)),
    makeRow('Ending Cash', (r) => r.endingCash.toFixed(0)),
    makeRow('Ending ARR', (r) => r.endingArr.toFixed(0)),
    makeRow(granularity === 'annual' ? 'YoY ARR Growth (%)' : 'YoY ARR Growth (%)', (r) =>
      r.yoyArrGrowthPct !== null ? r.yoyArrGrowthPct.toFixed(1) : ''
    ),
    makeRow('Ending Headcount', (r) => String(r.endingHeadcount)),
    makeRow('ARR per Employee', (r) => r.arrPerEmployee.toFixed(0)),
    makeRow('Rule of 40 (%)', (r) => (r.ruleOf40Pct !== null ? r.ruleOf40Pct.toFixed(1) : '')),
  ];

  return lines.join('\n');
}

/**
 * Generates a realistic 12-month customer cohort retention heatmap and logo churn curve
 * grounded in live growth, churn, expansion, and segment mix assumptions.
 */
export function buildCohortRetentionMatrix(
  inputs: ModelInputs,
  months: MonthlyProjection[]
): CohortRetentionSummary {
  const maxCohorts = Math.min(12, months.length);
  const maxAge = 12;

  const selfServeChurn = Math.max(0, inputs.monthlyChurnPct) / 100;
  const enterpriseChurn = inputs.segmentedRevenueEnabled
    ? Math.max(0, inputs.enterpriseChurnPct) / 100
    : selfServeChurn;
  const entShare = inputs.segmentedRevenueEnabled
    ? Math.min(1, Math.max(0, inputs.enterpriseSharePct / 100))
    : 0;
  const blendedChurn = (1 - entShare) * selfServeChurn + entShare * enterpriseChurn;
  const expansion = Math.max(0, inputs.expansionRatePct) / 100;
  const effectiveArpu = inputs.segmentedRevenueEnabled
    ? (1 - entShare) * inputs.arpu + entShare * inputs.enterpriseArpu
    : inputs.arpu;

  // Compute realistic survival multiplier with slight onboarding/early-life churn decay
  const logoRetentionAt = (age: number, baseChurn: number): number => {
    if (age === 0) return 1;
    let survival = 1;
    for (let t = 1; t <= age; t++) {
      // Early months carry slightly higher churn that stabilizes over tenure
      const tenureFactor = t === 1 ? 1.18 : t === 2 ? 1.1 : t === 3 ? 1.04 : Math.max(0.75, 1 - (t - 4) * 0.02);
      const stepChurn = Math.min(0.45, baseChurn * tenureFactor);
      survival *= 1 - stepChurn;
    }
    return survival;
  };

  const ndrAt = (age: number, baseChurn: number, cohortTilt = 1): number => {
    if (age === 0) return 1;
    let value = 1;
    for (let t = 1; t <= age; t++) {
      const tenureFactor = t === 1 ? 1.15 : t === 2 ? 1.08 : Math.max(0.78, 1 - (t - 3) * 0.018);
      const stepChurn = Math.min(0.45, baseChurn * tenureFactor * cohortTilt);
      // Slight ramp on expansion as accounts adopt product
      const expFactor = t <= 2 ? 0.65 : t <= 5 ? 0.95 : 1.08;
      value *= 1 - stepChurn + expansion * expFactor;
    }
    return value;
  };

  const cohorts: CohortRow[] = [];
  for (let c = 0; c < maxCohorts; c++) {
    const m = months[c];
    const startMrr = Math.max(effectiveArpu, Math.round(m.newMrr > 0 ? m.newMrr : m.endingMrr * 0.1));
    const startCustomers = Math.max(1, Math.round(startMrr / Math.max(1, effectiveArpu)));

    // Deterministic micro-variance per cohort so the heatmap feels authentic across signup months
    const cohortTilt = 0.92 + ((c * 37) % 17) * 0.01;
    const cells: CohortCell[] = [];

    for (let age = 0; age < maxAge; age++) {
      const calIdx = c + age;
      if (calIdx >= months.length) {
        cells.push({
          ageMonth: age,
          calendarMonthIndex: null,
          logoRetentionPct: 0,
          ndrPct: 0,
          retainedCustomers: 0,
          retainedMrr: 0,
        });
        continue;
      }
      const logoRet = logoRetentionAt(age, blendedChurn * cohortTilt);
      const ndrRet = ndrAt(age, blendedChurn, cohortTilt);
      cells.push({
        ageMonth: age,
        calendarMonthIndex: months[calIdx].monthIndex,
        logoRetentionPct: logoRet * 100,
        ndrPct: ndrRet * 100,
        retainedCustomers: Math.round(startCustomers * logoRet),
        retainedMrr: Math.round(startMrr * ndrRet),
      });
    }

    cohorts.push({
      cohortIndex: m.monthIndex,
      label: m.shortDateLabel,
      startingCustomers: startCustomers,
      startingMrr: startMrr,
      cells,
    });
  }

  const curve: CohortCurvePoint[] = [];
  for (let age = 0; age < maxAge; age++) {
    const benchmarkChurn = 0.008; // ~90%+ annual logo retention benchmark
    curve.push({
      ageMonth: age,
      label: `M${age}`,
      blendedLogoPct: Number((logoRetentionAt(age, blendedChurn) * 100).toFixed(1)),
      blendedNdrPct: Number((ndrAt(age, blendedChurn, 1) * 100).toFixed(1)),
      selfServeLogoPct: Number((logoRetentionAt(age, selfServeChurn) * 100).toFixed(1)),
      enterpriseLogoPct: Number((logoRetentionAt(age, enterpriseChurn) * 100).toFixed(1)),
      benchmarkLogoPct: Number((logoRetentionAt(age, benchmarkChurn) * 100).toFixed(1)),
    });
  }

  const lastPoint = curve[curve.length - 1];
  return {
    cohorts,
    curve,
    m12LogoRetentionPct: lastPoint ? lastPoint.blendedLogoPct : 100,
    m12NdrPct: lastPoint ? lastPoint.blendedNdrPct : 100,
    avgMonthlyLogoChurnPct: Number((blendedChurn * 100).toFixed(2)),
  };
}


