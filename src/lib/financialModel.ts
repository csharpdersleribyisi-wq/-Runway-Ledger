import {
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
  },
  {
    id: 'hire-founding-eng',
    role: 'Founding Engineers',
    department: 'Engineering',
    annualSalary: 155000,
    count: 2,
    startMonth: 1,
    enabled: true,
  },
  {
    id: 'hire-designer',
    role: 'Senior Product Designer',
    department: 'Product & Design',
    annualSalary: 145000,
    count: 1,
    startMonth: 3,
    enabled: true,
  },
  {
    id: 'hire-ae-1',
    role: 'Account Executive',
    department: 'Go-to-Market',
    annualSalary: 130000,
    count: 1,
    startMonth: 5,
    enabled: true,
  },
  {
    id: 'hire-fullstack',
    role: 'Full-Stack Engineer',
    department: 'Engineering',
    annualSalary: 165000,
    count: 1,
    startMonth: 8,
    enabled: true,
  },
  {
    id: 'hire-growth',
    role: 'Growth & Lifecycle Marketer',
    department: 'Go-to-Market',
    annualSalary: 125000,
    count: 1,
    startMonth: 11,
    enabled: true,
  },
  {
    id: 'hire-cs',
    role: 'Customer Success Lead',
    department: 'Go-to-Market',
    annualSalary: 110000,
    count: 1,
    startMonth: 15,
    enabled: true,
  },
];

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'seed-baseline',
    name: 'Seed Baseline',
    summary: '$1.8M cash, steady 10.5% MoM new MRR growth, controlled hiring.',
    inputs: {
      scenarioName: 'Seed Baseline',
      startYear: 2027,
      startMonth: 1,
      horizonMonths: 36,
      startingCash: 1800000,
      startingMrr: 28000,
      arpu: 280,
      mrrGrowthRatePct: 10.5,
      expansionRatePct: 1.5,
      monthlyChurnPct: 2.8,
      grossMarginPct: 82,
      baseMonthlyOpex: 12000,
      monthlyMarketingSpend: 9500,
      payrollBurdenPct: 18,
      cac: 1450,
      plannedRaiseAmount: 0,
      plannedRaiseMonth: 12,
      hires: DEFAULT_HIRES.map((h) => ({ ...h })),
    },
  },
  {
    id: 'hypergrowth-blitz',
    name: 'Series A Blitzscale',
    summary: 'Aggressive hiring & $24k/mo S&M spend chasing 15% gross growth.',
    inputs: {
      scenarioName: 'Series A Blitzscale',
      startYear: 2027,
      startMonth: 1,
      horizonMonths: 36,
      startingCash: 3200000,
      startingMrr: 55000,
      arpu: 420,
      mrrGrowthRatePct: 15.0,
      expansionRatePct: 2.2,
      monthlyChurnPct: 3.4,
      grossMarginPct: 80,
      baseMonthlyOpex: 22000,
      monthlyMarketingSpend: 24000,
      payrollBurdenPct: 20,
      cac: 2200,
      plannedRaiseAmount: 0,
      plannedRaiseMonth: 18,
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
        },
        {
          id: 'hire-sdr',
          role: 'Sales Development Reps',
          department: 'Go-to-Market',
          annualSalary: 95000,
          count: 2,
          startMonth: 6,
          enabled: true,
        },
        {
          id: 'hire-pm',
          role: 'Product Manager',
          department: 'Product & Design',
          annualSalary: 160000,
          count: 1,
          startMonth: 9,
          enabled: true,
        },
      ],
    },
  },
  {
    id: 'lean-default-alive',
    name: 'Lean Default-Alive',
    summary: 'Tight opex, delayed GTM hires, engineered for rapid break-even.',
    inputs: {
      scenarioName: 'Lean Default-Alive',
      startYear: 2027,
      startMonth: 1,
      horizonMonths: 36,
      startingCash: 1100000,
      startingMrr: 32000,
      arpu: 240,
      mrrGrowthRatePct: 9.0,
      expansionRatePct: 1.8,
      monthlyChurnPct: 2.0,
      grossMarginPct: 85,
      baseMonthlyOpex: 7500,
      monthlyMarketingSpend: 4500,
      payrollBurdenPct: 16,
      cac: 900,
      plannedRaiseAmount: 0,
      plannedRaiseMonth: 12,
      hires: [
        {
          id: 'hire-founders-lean',
          role: 'Founding Team (2 Co-Founders)',
          department: 'Operations',
          annualSalary: 105000,
          count: 2,
          startMonth: 1,
          enabled: true,
        },
        {
          id: 'hire-eng-lean',
          role: 'Founding Engineer',
          department: 'Engineering',
          annualSalary: 145000,
          count: 1,
          startMonth: 1,
          enabled: true,
        },
        {
          id: 'hire-fullstack-lean',
          role: 'Product Engineer',
          department: 'Engineering',
          annualSalary: 150000,
          count: 1,
          startMonth: 7,
          enabled: true,
        },
        {
          id: 'hire-ae-lean',
          role: 'First Account Executive',
          department: 'Go-to-Market',
          annualSalary: 120000,
          count: 1,
          startMonth: 12,
          enabled: true,
        },
      ],
    },
  },
  {
    id: 'stress-test',
    name: 'High-Churn Stress Test',
    summary: 'Slowing 6.5% growth with 5.2% churn to test runway resilience.',
    inputs: {
      scenarioName: 'High-Churn Stress Test',
      startYear: 2027,
      startMonth: 1,
      horizonMonths: 36,
      startingCash: 1350000,
      startingMrr: 26000,
      arpu: 220,
      mrrGrowthRatePct: 6.5,
      expansionRatePct: 0.8,
      monthlyChurnPct: 5.2,
      grossMarginPct: 78,
      baseMonthlyOpex: 13500,
      monthlyMarketingSpend: 11000,
      payrollBurdenPct: 18,
      cac: 1750,
      plannedRaiseAmount: 0,
      plannedRaiseMonth: 12,
      hires: DEFAULT_HIRES.map((h) => ({ ...h })),
    },
  },
];

function simulateMonths(inputs: ModelInputs, totalMonths: number): MonthlyProjection[] {
  const result: MonthlyProjection[] = [];
  const burdenMultiplier = 1 + inputs.payrollBurdenPct / 100;

  for (let m = 1; m <= totalMonths; m++) {
    const prev = result[m - 2];
    const { full: dateLabel, short: shortDateLabel } = formatMonthYear(
      inputs.startYear,
      inputs.startMonth,
      m - 1
    );

    const beginningMrr = m === 1 ? inputs.startingMrr : prev.endingMrr;
    const newMrr = beginningMrr * (inputs.mrrGrowthRatePct / 100);
    const expansionMrr = beginningMrr * (inputs.expansionRatePct / 100);
    const churnedMrr = beginningMrr * (inputs.monthlyChurnPct / 100);
    const endingMrr = Math.max(0, beginningMrr + newMrr + expansionMrr - churnedMrr);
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
    const marketingSpend = inputs.monthlyMarketingSpend;
    const totalOpex = payrollCost + fixedOpex + marketingSpend;
    const totalExpenses = cogs + totalOpex;
    const netBurn = totalOpex - grossProfit; // Positive = burning cash; negative = profit

    const capitalInjection =
      inputs.plannedRaiseAmount > 0 && inputs.plannedRaiseMonth === m
        ? inputs.plannedRaiseAmount
        : 0;

    const startingCash = m === 1 ? inputs.startingCash : prev.endingCash;
    const netCashFlow = -netBurn + capitalInjection;
    const endingCash = startingCash + netCashFlow;

    result.push({
      monthIndex: m,
      dateLabel,
      shortDateLabel,
      startingCash,
      endingCash,
      beginningMrr,
      newMrr,
      expansionMrr,
      churnedMrr,
      netNewMrr,
      endingMrr,
      arr,
      grossProfit,
      cogs,
      activeHeadcount,
      payrollCost,
      fixedOpex,
      marketingSpend,
      totalOpex,
      totalExpenses,
      netBurn,
      capitalInjection,
      netCashFlow,
      isBreakEven: netBurn <= 0,
      isZeroCash: endingCash <= 0,
      customersEstimate: inputs.arpu > 0 ? Math.round(endingMrr / inputs.arpu) : 0,
    });
  }

  return result;
}

export function runFinancialModel(inputs: ModelInputs): ModelSummary {
  // Simulate up to 120 months so we accurately detect break-even & zero-cash even beyond 36 mo
  const extendedMonths = simulateMonths(inputs, 120);
  const months = extendedMonths.slice(0, inputs.horizonMonths);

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

  // Find sustainable break-even month (first month where netBurn <= 0 and stays <= 0 for remaining extended window, or at least until horizon end)
  let breakEvenMonthIndex: number | null = null;
  let breakEvenDateLabel: string | null = null;

  for (let i = 0; i < extendedMonths.length; i++) {
    if (extendedMonths[i].netBurn <= 0) {
      // Confirm no subsequent hire in horizon breaks it back into burn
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

  // Peak burn & lowest cash inside the display horizon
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

  // Runway status classification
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

  // Unit Economics
  const netMonthlyGrowthPct =
    inputs.mrrGrowthRatePct + inputs.expansionRatePct - inputs.monthlyChurnPct;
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

  // Year 1 Efficiency metrics (Month 1..12)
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
    unitEconomics,
  };
}

export interface SensitivityCell {
  growthPct: number;
  churnPct: number;
  runwayMonths: number | null;
  breakEvenMonthIndex: number | null;
  isCurrent: boolean;
}

export function buildSensitivityMatrix(inputs: ModelInputs): {
  growthDeltas: number[];
  churnDeltas: number[];
  grid: SensitivityCell[][];
} {
  const growthDeltas = [-4, -2, 0, 2, 4];
  const churnDeltas = [-1.5, -0.75, 0, 0.75, 1.5];

  const grid = churnDeltas.map((cd) => {
    const churnPct = Math.max(0, Number((inputs.monthlyChurnPct + cd).toFixed(2)));
    return growthDeltas.map((gd) => {
      const growthPct = Math.max(0, Number((inputs.mrrGrowthRatePct + gd).toFixed(2)));
      const sim = runFinancialModel({
        ...inputs,
        mrrGrowthRatePct: growthPct,
        monthlyChurnPct: churnPct,
      });
      return {
        growthPct,
        churnPct,
        runwayMonths: sim.runwayMonths,
        breakEvenMonthIndex: sim.breakEvenMonthIndex,
        isCurrent: cd === 0 && gd === 0,
      };
    });
  });

  return { growthDeltas, churnDeltas, grid };
}

export function exportLedgerCsv(inputs: ModelInputs, summary: ModelSummary): string {
  const headers = [
    'Month #',
    'Date',
    'Headcount',
    'Beginning MRR',
    'New MRR',
    'Expansion MRR',
    'Churned MRR',
    'Ending MRR',
    'ARR',
    'Gross Profit',
    'Payroll Cost',
    'Fixed OpEx',
    'Marketing Spend',
    'Total OpEx',
    'Net Burn',
    'Capital Injection',
    'Starting Cash',
    'Ending Cash',
  ];

  const rows = summary.months.map((m) => [
    m.monthIndex,
    m.dateLabel,
    m.activeHeadcount,
    m.beginningMrr.toFixed(0),
    m.newMrr.toFixed(0),
    m.expansionMrr.toFixed(0),
    m.churnedMrr.toFixed(0),
    m.endingMrr.toFixed(0),
    m.arr.toFixed(0),
    m.grossProfit.toFixed(0),
    m.payrollCost.toFixed(0),
    m.fixedOpex.toFixed(0),
    m.marketingSpend.toFixed(0),
    m.totalOpex.toFixed(0),
    m.netBurn.toFixed(0),
    m.capitalInjection.toFixed(0),
    m.startingCash.toFixed(0),
    m.endingCash.toFixed(0),
  ]);

  const metaComment = `# Scenario: ${inputs.scenarioName} | Starting Cash: $${inputs.startingCash} | MRR Growth: ${inputs.mrrGrowthRatePct}% | Churn: ${inputs.monthlyChurnPct}%`;
  return [metaComment, headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}
