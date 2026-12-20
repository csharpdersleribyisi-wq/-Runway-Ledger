import React, { useMemo } from 'react';
import { ArrowRight, CheckCircle2, Target } from 'lucide-react';
import { ModelInputs, ModelSummary } from '../types/model';
import { solveDefaultAlive } from '../lib/financialModel';
import { formatCurrency } from '../lib/formatters';

interface DefaultAliveSolverProps {
  inputs: ModelInputs;
  summary: ModelSummary;
  survivalProbabilityPct: number;
  onApplyPatch: (patch: Partial<ModelInputs>) => void;
}

export const DefaultAliveSolver: React.FC<DefaultAliveSolverProps> = ({
  inputs,
  summary,
  survivalProbabilityPct,
  onApplyPatch,
}) => {
  const solver = useMemo(() => solveDefaultAlive(inputs), [inputs]);

  const applyOpexCut = () => {
    if (solver.opexCutNeededPct === null) return;
    const mult = Math.max(0, 1 - solver.opexCutNeededPct / 100);
    onApplyPatch({
      baseMonthlyOpex: Math.round(inputs.baseMonthlyOpex * mult),
      variableOpexPerHead: Math.round(inputs.variableOpexPerHead * mult),
      monthlyMarketingSpend: Math.round(inputs.monthlyMarketingSpend * mult),
      marketingPctOfMrr: Number((inputs.marketingPctOfMrr * mult).toFixed(2)),
    });
  };

  return (
    <section
      aria-label="Default-Alive Goal-Seek Solver"
      className="bg-white border border-slate-200 rounded-xl p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4 mb-5">
        <div className="flex items-start gap-2.5">
          <div
            className={`mt-0.5 rounded-lg p-1.5 ${
              solver.isAlreadyDefaultAlive
                ? 'bg-green-50 text-green-700'
                : 'bg-teal-50 text-teal-800'
            }`}
          >
            {solver.isAlreadyDefaultAlive ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <Target className="h-4 w-4" />
            )}
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Default-Alive Goal-Seek Solver
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {solver.isAlreadyDefaultAlive
                ? `Current plan reaches break-even at Month ${summary.breakEvenMonthIndex} with ${formatCurrency(summary.lowestCash, true)} minimum cash buffer.`
                : `Exact single-lever adjustments needed to reach break-even before cash hits $0 (Monte Carlo survival odds: ${survivalProbabilityPct.toFixed(0)}%).`}
            </p>
          </div>
        </div>

        <span
          className={`font-mono text-xs font-semibold tabular-nums ${
            solver.isAlreadyDefaultAlive ? 'text-green-700' : 'text-amber-700'
          }`}
        >
          {solver.isAlreadyDefaultAlive
            ? `Default Alive · ${survivalProbabilityPct.toFixed(0)}% MC survival`
            : summary.zeroCashDateLabel
            ? `Zero cash in ${summary.runwayMonths?.toFixed(1)} mo (${summary.zeroCashDateLabel})`
            : 'Break-even not yet reached'}
        </span>
      </div>

      {solver.isAlreadyDefaultAlive ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
            <div className="text-slate-500">Minimum Cash Cushion</div>
            <div className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
              {formatCurrency(summary.lowestCash)}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              Trough occurs in {summary.lowestCashMonthLabel}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
            <div className="text-slate-500">Operating Break-Even</div>
            <div className="mt-1 font-mono text-lg font-semibold text-green-700 tabular-nums">
              Month {summary.breakEvenMonthIndex} ({summary.breakEvenDateLabel})
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              Gross profit sustains OpEx without further raises
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
            <div className="text-slate-500">Monte Carlo Survival Odds</div>
            <div className="mt-1 font-mono text-lg font-semibold text-teal-800 tabular-nums">
              {survivalProbabilityPct.toFixed(0)}%
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              Across 240 randomized growth & churn paths
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 text-xs">
          {/* Lever 1: Organic Growth */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="font-medium text-slate-600">1. Accelerate Organic Growth</div>
              <div className="mt-1.5 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                {solver.growthNeededPct !== null
                  ? `${solver.growthNeededPct.toFixed(1)}% / mo`
                  : 'Not feasible alone'}
              </div>
              <div className="mt-1 text-[11px] text-slate-500 font-mono tabular-nums">
                {solver.growthDeltaPct !== null
                  ? `+${solver.growthDeltaPct.toFixed(1)} pts vs. ${inputs.mrrGrowthRatePct}% now`
                  : 'Exceeds 40%/mo single-lever ceiling'}
              </div>
            </div>
            {solver.growthNeededPct !== null && (
              <button
                type="button"
                onClick={() => onApplyPatch({ mrrGrowthRatePct: solver.growthNeededPct! })}
                className="inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:border-teal-700 hover:text-teal-800 cursor-pointer"
              >
                <span>Apply {solver.growthNeededPct.toFixed(1)}% Growth</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            )}
          </div>

          {/* Lever 2: Churn Reduction */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="font-medium text-slate-600">2. Cut Monthly Churn</div>
              <div className="mt-1.5 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                {solver.churnNeededPct !== null
                  ? `${solver.churnNeededPct.toFixed(1)}% / mo`
                  : 'Not enough alone'}
              </div>
              <div className="mt-1 text-[11px] text-slate-500 font-mono tabular-nums">
                {solver.churnDeltaPct !== null
                  ? `${solver.churnDeltaPct.toFixed(1)} pts vs. ${inputs.monthlyChurnPct}% now`
                  : 'Even 0% churn requires burn or growth help'}
              </div>
            </div>
            {solver.churnNeededPct !== null && (
              <button
                type="button"
                onClick={() => onApplyPatch({ monthlyChurnPct: solver.churnNeededPct! })}
                className="inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:border-teal-700 hover:text-teal-800 cursor-pointer"
              >
                <span>Apply {solver.churnNeededPct.toFixed(1)}% Churn</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            )}
          </div>

          {/* Lever 3: Non-Payroll OpEx & S&M Cut */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="font-medium text-slate-600">3. Trim OpEx & S&M</div>
              <div className="mt-1.5 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                {solver.opexCutNeededPct !== null
                  ? `-${solver.opexCutNeededPct}% non-payroll`
                  : 'Payroll dominates burn'}
              </div>
              <div className="mt-1 text-[11px] text-slate-500 font-mono tabular-nums">
                {solver.opexMonthlySavings !== null
                  ? `Saves ~${formatCurrency(solver.opexMonthlySavings, true)}/mo initially`
                  : 'Pause or delay hires in Hiring Plan'}
              </div>
            </div>
            {solver.opexCutNeededPct !== null && (
              <button
                type="button"
                onClick={applyOpexCut}
                className="inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:border-teal-700 hover:text-teal-800 cursor-pointer"
              >
                <span>Apply -{solver.opexCutNeededPct}% Cut</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            )}
          </div>

          {/* Lever 4: Bridge Cash Needed */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="font-medium text-slate-600">4. Minimum Cash Bridge</div>
              <div className="mt-1.5 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                {solver.bridgeCashNeeded !== null
                  ? `+${formatCurrency(solver.bridgeCashNeeded, true)}`
                  : 'Exceeds $15M'}
              </div>
              <div className="mt-1 text-[11px] text-slate-500 font-mono tabular-nums">
                {solver.bridgeCashNeeded !== null
                  ? 'Bridges trough through break-even'
                  : 'Combine growth or OpEx levers'}
              </div>
            </div>
            {solver.bridgeCashNeeded !== null && (
              <button
                type="button"
                onClick={() =>
                  onApplyPatch({
                    cashEvents: [
                      ...inputs.cashEvents,
                      {
                        id: `evt-bridge-${Date.now()}`,
                        label: `Default-Alive SAFE Bridge`,
                        type: 'safe',
                        amount: solver.bridgeCashNeeded!,
                        valuationCap: Math.max(solver.bridgeCashNeeded! * 5, 10000000),
                        safeDiscountPct: 20,
                        month: 2,
                        enabled: true,
                      },
                    ],
                  })
                }
                className="inline-flex items-center justify-center gap-1.5 rounded-md bg-teal-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-800 cursor-pointer"
              >
                <span>Add SAFE Bridge</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
