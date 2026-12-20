import {
  CashEvent,
  ModelInputs,
  ModelSummary,
  MonthlyProjection,
  PlannedHire,
  ScenarioPreset,
  UnitEconomics,
} from '../types/model';
import { formatMonthYear } from './formatters';

export const DEFAULT_HIRES: PlannedHire[] = [
  {
    id: 'hire-founders',
    role: 'Founding Team (2 Co-Founders)',
    department: 'Operations',
    annualSalary: 125000,
    count: 2,
    startMonth: 1,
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
    enabled: true,
    monthlyNewMrrQuota: 1200,
  },
];

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'seed-baseline',
    name: 'Seed Baseline',
    summary: '$1.8M cash, GTM-linked new MRR, 1.5% annual growth decay, controlled hiring.',
    inputs: {
      scenarioName: 'Seed Baseline',
      startYear: 2027,
      startMonth: 1,
      horizonMonths: 36,
      startingCash: 1800000,
      startingMrr: 28000,
      arpu: 280,
      mrrGrowthRatePct: 7.5,
      annualGrowthDecayPct: 1.5,
      expansionRatePct: 1.5,
      monthlyChurnPct: 2.8,
      grossMarginPct: 82,
      annualPrepaySharePct: 20,
      annualDiscountPct: 10,
      baseMonthlyOpex: 10500,
      variableOpexPerHead: 450,
      monthlyMarketingSpend: 9500,
      payrollBurdenPct: 18,
      cac: 1450,
      gtmLinkEnabled: true,
      gtmRampMonths: 3,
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
    summary: 'Aggressive hiring, $24k/mo S&M spend, and $4.5M Series A planned in M12.',
    inputs: {
      scenarioName: 'Series A Blitzscale',
      startYear: 2027,
      startMonth: 1,
      horizonMonths: 36,
      startingCash: 2400000,
      startingMrr: 55000,
      arpu: 420,
      mrrGrowthRatePct: 9.5,
      annualGrowthDecayPct: 1.8,
      expansionRatePct: 2.2,
      monthlyChurnPct: 3.4,
      grossMarginPct: 80,
      annualPrepaySharePct: 25,
      annualDiscountPct: 10,
      baseMonthlyOpex: 18000,
      variableOpexPerHead: 600,
      monthlyMarketingSpend: 24000,
      payrollBurdenPct: 20,
      cac: 2200,
      gtmLinkEnabled: true,
      gtmRampMonths: 3,
      cashEvents: [
        {
          id: 'evt-series-a',
          label: 'Series A Equity Round',
          type: 'raise',
          amount: 4500000,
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
      startingMrr: 32000,
      arpu: 240,
      mrrGrowthRatePct: 7.0,
      annualGrowthDecayPct: 1.0,
      expansionRatePct: 1.8,
      monthlyChurnPct: 2.0,
      grossMarginPct: 85,
      annualPrepaySharePct: 30,
      annualDiscountPct: 10,
      baseMonthlyOpex: 6500,
      variableOpexPerHead: 350,
      monthlyMarketingSpend: 4500,
      payrollBurdenPct: 16,
      cac: 900,
      gtmLinkEnabled: true,
      gtmRampMonths: 3,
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
      startingMrr: 26000,
      arpu: 220,
      mrrGrowthRatePct: 4.5,
      annualGrowthDecayPct: 1.5,
      expansionRatePct: 0.8,
      monthlyChurnPct: 5.2,
      grossMarginPct: 78,
      annualPrepaySharePct: 10,
      annualDiscountPct: 12,
      baseMonthlyOpex: 12000,
      variableOpexPerHead: 500,
      monthlyMarketingSpend: 11000,
      payrollBurdenPct: 18,
      cac: 1750,
      gtmLinkEnabled: true,
      gtmRampMonths: 3,
      cashEvents: [],
      monthOverrides: {},
      hires: DEFAULT_HIRES.map((h) => ({ ...h })),
    },
  },
];

/**
 * Safely migrates any older saved v1 ModelInputs object into the v2 schema.
 */
export function normalizeModelInputs(raw: Partial<ModelInputs>): ModelInputs {
  const base = SCENARIO_PRESETS[0].inputs;

  let cashEvents: CashEvent[] = Array.isArray(raw.cashEvents)
    ? raw.cashEvents.map((e) => ({ ...e }))
    : [];

  if (!Array.isArray(raw.cashEvents) && typeof raw.plannedRaiseAmount === 'number' && raw.plannedRaiseAmount > 0) {
    cashEvents = [
      {
        id: 'evt-migrated-raise',
        label: 'Planned Raise / Bridge',
        type: 'raise',
        amount: raw.plannedRaiseAmount,
        month: raw.plannedRaiseMonth || 12,
        enabled: true,
      },
    ];
  }

  const hires: PlannedHire[] = Array.isArray(raw.hires)
    ? raw.hires.map((h) => ({
        ...h,
        monthlyNewMrrQuota:
          typeof h.monthlyNewMrrQuota === 'number'
            ? h.monthlyNewMrrQuota
            : h.department === 'Go-to-Market'
            ? 4500
            : 0,
      }))
    : base.hires.map((h) => ({ ...h }));

  return {
    ...base,
    ...raw,
    annualGrowthDecayPct:
      typeof raw.annualGrowthDecayPct === 'number' ? raw.annualGrowthDecayPct : 1.5,
    annualPrepaySharePct:
      typeof raw.annualPrepaySharePct === 'number' ? raw.annualPrepaySharePct : 20,
    annualDiscountPct:
      typeof raw.annualDiscountPct === 'number' ? raw.annualDiscountPct : 10,
    variableOpexPerHead:
      typeof raw.variableOpexPerHead === 'number' ? raw.variableOpexPerHead : 450,
    gtmLinkEnabled:
      typeof raw.gtmLinkEnabled === 'boolean' ? raw.gtmLinkEnabled : true,
    gtmRampMonths:
      typeof raw.gtmRampMonths === 'number' ? Math.max(1, raw.gtmRampMonths) : 3,
    cashEvents,
    monthOverrides:
      raw.monthOverrides && typeof raw.monthOverrides === 'object'
        ? raw.monthOverrides
        : {},
    hires,
  };
}

interface SimulationStepOptions {
  applyOverrides: boolean;
}

function simulateMonths(
  inputs: ModelInputs,
  totalMonths: number,
  options: SimulationStepOptions
): MonthlyProjection[] {
  const result: MonthlyProjection[] = [];
  const burdenMultiplier = 1 + inputs.payrollBurdenPct / 100;
  const rampMonths = Math.max(1, Math.round(inputs.gtmRampMonths || 3));

  const annualShare = Math.min(1, Math.max(0, (inputs.annualPrepaySharePct || 0) / 100));
  const annualDiscount = Math.min(0.5, Math.max(0, (inputs.annualDiscountPct || 0) / 100));
  const annualSurvival12m = Math.pow(
    Math.max(0, 1 - inputs.monthlyChurnPct / 100),
    12
  );
  // Seed staggered existing annual contract renewals across months 1..12
  const annualRenewalQueue = new Array<number>(totalMonths + 24).fill(0);
  if (annualShare > 0 && inputs.startingMrr > 0) {
    const monthlyExistingRenewal = (inputs.startingMrr * annualShare) / 12;
    for (let k = 1; k <= 12; k++) {
      annualRenewalQueue[k] = monthlyExistingRenewal;
    }
  }

  for (let m = 1; m <= totalMonths; m++) {
    const prev = result[m - 2];
    const { full: dateLabel, short: shortDateLabel } = formatMonthYear(
      inputs.startYear,
      inputs.startMonth,
      m - 1
    );

    const beginningMrr = m === 1 ? inputs.startingMrr : prev.endingMrr;

    // Dynamic organic growth rate tapers smoothly with annualGrowthDecayPct
    const yearsElapsed = (m - 1) / 12;
    const effectiveOrganicGrowthPct = Math.max(
      0,
      inputs.mrrGrowthRatePct - inputs.annualGrowthDecayPct * yearsElapsed
    );
    const organicNewMrr = beginningMrr * (effectiveOrganicGrowthPct / 100);

    // GTM-linked new MRR from paid marketing & quota-carrying GTM hires
    let gtmPaidNewMrr = 0;
    let gtmHireNewMrr = 0;
    if (inputs.gtmLinkEnabled) {
      if (inputs.cac > 0 && inputs.monthlyMarketingSpend > 0 && inputs.arpu > 0) {
        gtmPaidNewMrr = (inputs.monthlyMarketingSpend / inputs.cac) * inputs.arpu;
      }
      for (const hire of inputs.hires) {
        if (
          hire.enabled &&
          hire.startMonth <= m &&
          hire.count > 0 &&
          (hire.monthlyNewMrrQuota || 0) > 0
        ) {
          const tenureMonths = m - hire.startMonth + 1;
          const rampFactor = Math.min(1, tenureMonths / rampMonths);
          gtmHireNewMrr += hire.count * (hire.monthlyNewMrrQuota || 0) * rampFactor;
        }
      }
    }

    const newMrr = organicNewMrr + gtmPaidNewMrr + gtmHireNewMrr;
    const expansionMrr = beginningMrr * (inputs.expansionRatePct / 100);
    const churnedMrr = beginningMrr * (inputs.monthlyChurnPct / 100);
    const formulaEndingMrr = Math.max(0, beginningMrr + newMrr + expansionMrr - churnedMrr);

    const override = options.applyOverrides ? inputs.monthOverrides?.[m] : undefined;
    const endingMrr =
      override && typeof override.endingMrr === 'number'
        ? Math.max(0, override.endingMrr)
        : formulaEndingMrr;

    const netNewMrr = endingMrr - beginningMrr;
    const arr = endingMrr * 12;

    const grossProfit = endingMrr * (inputs.grossMarginPct / 100);
    const cogs = endingMrr - grossProfit;

    let activeHeadcount = 0;
    let payrollCost = 0;
    for (const hire of inputs.hires) {
      if (hire.enabled && hire.startMonth <= m && hire.count > 0) {
        activeHeadcount += hire.count;
        payrollCost += hire.count * (hire.annualSalary / 12) * burdenMultiplier;
      }
    }

    const fixedOpex = inputs.baseMonthlyOpex;
    const variableOpex = activeHeadcount * inputs.variableOpexPerHead;
    const marketingSpend = inputs.monthlyMarketingSpend;
    const formulaTotalOpex = payrollCost + fixedOpex + variableOpex + marketingSpend;

    const totalOpex =
      override && typeof override.totalOpex === 'number'
        ? Math.max(0, override.totalOpex)
        : formulaTotalOpex;

    const totalExpenses = cogs + totalOpex;
    const netBurn = totalOpex - grossProfit; // Operating accrual net burn

    // Annual upfront vs monthly billing cash timing
    const monthlyCollected = endingMrr * (1 - annualShare);
    const newAnnualMrr = (newMrr + expansionMrr) * annualShare;
    const renewingAnnualMrr = annualRenewalQueue[m] || 0;
    const annualBilledMrr = newAnnualMrr + renewingAnnualMrr;
    const annualUpfrontCash = annualBilledMrr * 12 * (1 - annualDiscount);
    if (annualBilledMrr > 0 && m + 12 < annualRenewalQueue.length) {
      annualRenewalQueue[m + 12] += annualBilledMrr * annualSurvival12m;
    }
    const cashCollected = monthlyCollected + annualUpfrontCash;
    const workingCapitalBoost = cashCollected - endingMrr;
    const netCashBurn = totalExpenses - cashCollected;

    // Aggregate enabled cash events for month m
    const eventsThisMonth = inputs.cashEvents.filter((e) => e.enabled && e.month === m);
    let capitalInjection = 0;
    for (const evt of eventsThisMonth) {
      if (evt.type === 'outflow') {
        capitalInjection -= Math.abs(evt.amount);
      } else {
        capitalInjection += Math.abs(evt.amount);
      }
    }

    const startingCash = m === 1 ? inputs.startingCash : prev.endingCash;
    const netCashFlow = -netCashBurn + capitalInjection;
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
      baselineEndingMrr: formulaEndingMrr,
      arr,
      cashCollected,
      workingCapitalBoost,
      grossProfit,
      cogs,
      activeHeadcount,
      payrollCost,
      fixedOpex,
      variableOpex,
      marketingSpend,
      totalOpex,
      totalExpenses,
      netBurn,
      netCashBurn,
      capitalInjection,
      eventsThisMonth,
      netCashFlow: endingCash - startingCash,
      isBreakEven: netBurn <= 0,
      isZeroCash: endingCash <= 0,
      isActual: Boolean(override?.isActual),
      hasOverride,
      override,
      customersEstimate: inputs.arpu > 0 ? Math.round(endingMrr / inputs.arpu) : 0,
    });
  }

  return result;
}

export function runFinancialModel(inputs: ModelInputs): ModelSummary {
  const extendedMonths = simulateMonths(inputs, 120, { applyOverrides: true });
  const pureBaselineMonths = simulateMonths(inputs, inputs.horizonMonths, {
    applyOverrides: false,
  });

  const months = extendedMonths.slice(0, inputs.horizonMonths).map((m, idx) => ({
    ...m,
    baselineEndingCash: pureBaselineMonths[idx]?.endingCash ?? m.baselineEndingCash,
    baselineEndingMrr: pureBaselineMonths[idx]?.endingMrr ?? m.baselineEndingMrr,
  }));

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

  // Actuals tracking summary
  const actualRows = months.filter((m) => m.isActual || m.hasOverride);
  const lastActual = actualRows.length > 0 ? actualRows[actualRows.length - 1] : null;
  const actualsLastMonthIndex = lastActual ? lastActual.monthIndex : null;
  const cashVarianceVsPlan = lastActual
    ? lastActual.endingCash - lastActual.baselineEndingCash
    : null;
  const mrrVarianceVsPlan = lastActual
    ? lastActual.endingMrr - lastActual.baselineEndingMrr
    : null;

  // Unit Economics
  const month1 = months[0];
  const month1GrossGrowthPct =
    inputs.startingMrr > 0 ? (month1.newMrr / inputs.startingMrr) * 100 : inputs.mrrGrowthRatePct;
  const netMonthlyGrowthPct =
    month1GrossGrowthPct + inputs.expansionRatePct - inputs.monthlyChurnPct;
  const grossMarginRatio = inputs.grossMarginPct / 100;
  const ltvIsCapped = inputs.monthlyChurnPct <= 0;
  const avgLifetimeMonths =
    inputs.monthlyChurnPct > 0 ? 1 / (inputs.monthlyChurnPct / 100) : 60;
  const ltv = inputs.arpu * grossMarginRatio * avgLifetimeMonths;
  const monthlyGrossProfitPerCustomer = inputs.arpu * grossMarginRatio;
  const cacPaybackMonths =
    monthlyGrossProfitPerCustomer > 0
      ? inputs.cac / monthlyGrossProfitPerCustomer
      : Infinity;
  const ltvCacRatio = inputs.cac > 0 ? ltv / inputs.cac : Infinity;
  const netDollarRetention12mPct =
    Math.pow(1 + (inputs.expansionRatePct - inputs.monthlyChurnPct) / 100, 12) * 100;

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
  const year1NewCustomers = inputs.arpu > 0 ? year1GrossNewMrr / inputs.arpu : 0;
  const impliedBlendedCac =
    year1NewCustomers > 0.5 ? year1Marketing / year1NewCustomers : null;

  const lastHorizonMonth = months[months.length - 1];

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
    impliedBlendedCac,
    startingCustomers: inputs.arpu > 0 ? Math.round(inputs.startingMrr / inputs.arpu) : 0,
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
    actualsLastMonthIndex,
    cashVarianceVsPlan,
    mrrVarianceVsPlan,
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
  // If any value dipped below 0, shift the entire 5-point window up to start at 0
  // while ensuring cleanCurrent remains explicitly present.
  if (raw[0] < 0) {
    const shifted = [0, 1, 2, 3, 4].map((idx) =>
      Number((idx * step).toFixed(2))
    );
    if (!shifted.some((v) => Math.abs(v - cleanCurrent) < 0.001)) {
      // Replace nearest neighbor with cleanCurrent so the active value is always in the grid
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
  const downsideInputs: ModelInputs = {
    ...baseInputs,
    scenarioName: `${baseInputs.scenarioName} (Downside)`,
    mrrGrowthRatePct: Math.max(0, Number((baseInputs.mrrGrowthRatePct - 3.0).toFixed(1))),
    monthlyChurnPct: Number((baseInputs.monthlyChurnPct + 1.5).toFixed(1)),
    expansionRatePct: Math.max(0, Number((baseInputs.expansionRatePct - 0.5).toFixed(1))),
    annualPrepaySharePct: Math.max(0, baseInputs.annualPrepaySharePct - 10),
  };

  const upsideInputs: ModelInputs = {
    ...baseInputs,
    scenarioName: `${baseInputs.scenarioName} (Upside)`,
    mrrGrowthRatePct: Number((baseInputs.mrrGrowthRatePct + 3.0).toFixed(1)),
    monthlyChurnPct: Math.max(0, Number((baseInputs.monthlyChurnPct - 0.8).toFixed(1))),
    expansionRatePct: Number((baseInputs.expansionRatePct + 0.6).toFixed(1)),
    annualPrepaySharePct: Math.min(80, baseInputs.annualPrepaySharePct + 10),
  };

  return {
    downside: {
      key: 'downside',
      label: 'Downside Case',
      description: '-3.0% growth · +1.5% churn · -10% annual prepay',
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
      description: '+3.0% growth · -0.8% churn · +10% annual prepay',
      inputs: upsideInputs,
      summary: runFinancialModel(upsideInputs),
    },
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
    'Payroll Cost',
    'Fixed + Var OpEx',
    'Marketing Spend',
    'Total OpEx',
    'Operating Net Burn',
    'Cash Net Burn',
    'Capital Events',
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
    m.payrollCost.toFixed(0),
    (m.fixedOpex + m.variableOpex).toFixed(0),
    m.marketingSpend.toFixed(0),
    m.totalOpex.toFixed(0),
    m.netBurn.toFixed(0),
    m.netCashBurn.toFixed(0),
    m.capitalInjection.toFixed(0),
    m.startingCash.toFixed(0),
    m.endingCash.toFixed(0),
  ]);

  const metaComment = `# Scenario: ${inputs.scenarioName} | Starting Cash: $${inputs.startingCash} | Organic Growth: ${inputs.mrrGrowthRatePct}% | Churn: ${inputs.monthlyChurnPct}% | Annual Prepay: ${inputs.annualPrepaySharePct}%`;
  return [metaComment, headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}
