import React, { useMemo } from 'react';
import { ModelInputs, ModelSummary } from '../types/model';
import { buildSensitivityMatrix } from '../lib/financialModel';
import { formatCurrency, formatPercent } from '../lib/formatters';

interface UnitEconomicsPanelProps {
  inputs: ModelInputs;
  summary: ModelSummary;
  onApplyGrowthAndChurn: (growthPct: number, churnPct: number) => void;
}

export const UnitEconomicsPanel: React.FC<UnitEconomicsPanelProps> = ({
  inputs,
  summary,
  onApplyGrowthAndChurn,
}) => {
  const ue = summary.unitEconomics;
  const matrix = useMemo(() => buildSensitivityMatrix(inputs), [inputs]);

  const ltvCacGrade =
    ue.ltvCacRatio >= 5
      ? { label: 'Elite (>= 5x)', color: 'text-green-700' }
      : ue.ltvCacRatio >= 3
      ? { label: 'Healthy (3x–5x)', color: 'text-teal-700' }
      : ue.ltvCacRatio >= 1.5
      ? { label: 'Watch (1.5x–3x)', color: 'text-amber-700' }
      : { label: 'Unsustainable (< 1.5x)', color: 'text-red-600' };

  const paybackGrade =
    ue.cacPaybackMonths <= 12
      ? { label: 'Efficient (<= 12 mo)', color: 'text-green-700' }
      : ue.cacPaybackMonths <= 18
      ? { label: 'Standard (12–18 mo)', color: 'text-amber-700' }
      : { label: 'Slow (> 18 mo)', color: 'text-red-600' };

  const burnMultipleGrade =
    ue.burnMultipleYear1 === null
      ? { label: 'No net ARR gain', color: 'text-slate-500' }
      : ue.burnMultipleYear1 <= 1.0
      ? { label: 'Best-in-class (<= 1.0x)', color: 'text-green-700' }
      : ue.burnMultipleYear1 <= 2.0
      ? { label: 'Good (1.0x–2.0x)', color: 'text-teal-700' }
      : { label: 'Capital heavy (> 2.0x)', color: 'text-amber-700' };

  return (
    <div className="space-y-6">
      {/* Core SaaS Unit Economics Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-4 mb-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">SaaS Unit Economics</h2>
            <p className="text-sm text-slate-600">
              Customer lifetime economics, capital efficiency, and retention cohorts derived from
              live inputs.
            </p>
          </div>
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {ue.startingCustomers} start accounts · {ue.horizonEndCustomers} at M
            {inputs.horizonMonths}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-6">
          <div className="space-y-1">
            <div className="text-xs font-medium text-slate-500">LTV : CAC Ratio</div>
            <div className="text-2xl font-mono font-semibold text-slate-900 tabular-nums">
              {Number.isFinite(ue.ltvCacRatio) ? `${ue.ltvCacRatio.toFixed(1)}x` : '∞'}
            </div>
            <div className={`text-xs font-medium ${ltvCacGrade.color}`}>{ltvCacGrade.label}</div>
            <div className="text-xs text-slate-500 font-mono tabular-nums pt-0.5">
              LTV {formatCurrency(ue.ltv)} vs CAC {formatCurrency(ue.cac)}
              {ue.ltvIsCapped ? ' (60m cap)' : ''}
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-xs font-medium text-slate-500">CAC Payback Period</div>
            <div className="text-2xl font-mono font-semibold text-slate-900 tabular-nums">
              {Number.isFinite(ue.cacPaybackMonths)
                ? `${ue.cacPaybackMonths.toFixed(1)} mo`
                : '—'}
            </div>
            <div className={`text-xs font-medium ${paybackGrade.color}`}>{paybackGrade.label}</div>
            <div className="text-xs text-slate-500 font-mono tabular-nums pt-0.5">
              {formatCurrency(inputs.arpu * (inputs.grossMarginPct / 100))}/mo gross margin / acct
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-xs font-medium text-slate-500">Year 1 Burn Multiple</div>
            <div className="text-2xl font-mono font-semibold text-slate-900 tabular-nums">
              {ue.burnMultipleYear1 !== null ? `${ue.burnMultipleYear1.toFixed(2)}x` : '—'}
            </div>
            <div className={`text-xs font-medium ${burnMultipleGrade.color}`}>
              {burnMultipleGrade.label}
            </div>
            <div className="text-xs text-slate-500 pt-0.5">Net Burn / Net New ARR (Year 1)</div>
          </div>

          <div className="space-y-1 border-t border-slate-100 pt-5">
            <div className="text-xs font-medium text-slate-500">12-Month Net Dollar Retention</div>
            <div className="text-2xl font-mono font-semibold text-slate-900 tabular-nums">
              {formatPercent(ue.netDollarRetention12mPct, 0)}
            </div>
            <div
              className={`text-xs font-medium ${
                ue.netDollarRetention12mPct >= 100 ? 'text-green-700' : 'text-amber-700'
              }`}
            >
              {ue.netDollarRetention12mPct >= 100
                ? 'Net negative dollar churn'
                : 'Existing cohort contraction'}
            </div>
            <div className="text-xs text-slate-500 font-mono tabular-nums pt-0.5">
              +{inputs.expansionRatePct}% exp / -{inputs.monthlyChurnPct}% churn monthly
            </div>
          </div>

          <div className="space-y-1 border-t border-slate-100 pt-5">
            <div className="text-xs font-medium text-slate-500">Average Customer Lifetime</div>
            <div className="text-2xl font-mono font-semibold text-slate-900 tabular-nums">
              {inputs.monthlyChurnPct > 0 ? `${ue.avgLifetimeMonths.toFixed(1)} mo` : '60+ mo'}
            </div>
            <div className="text-xs text-slate-600">
              {inputs.monthlyChurnPct > 0
                ? `Implied by ${inputs.monthlyChurnPct}% monthly churn`
                : 'Zero churn modeled'}
            </div>
            <div className="text-xs text-slate-500 font-mono tabular-nums pt-0.5">
              ARPU {formatCurrency(inputs.arpu)} · {inputs.grossMarginPct}% GM
            </div>
          </div>

          <div className="space-y-1 border-t border-slate-100 pt-5">
            <div className="text-xs font-medium text-slate-500">Year 1 Rule of 40 & Blended CAC</div>
            <div className="text-2xl font-mono font-semibold text-slate-900 tabular-nums">
              {formatPercent(ue.ruleOf40Year1Pct, 0)}
            </div>
            <div
              className={`text-xs font-medium ${
                ue.ruleOf40Year1Pct >= 40 ? 'text-green-700' : 'text-slate-600'
              }`}
            >
              {ue.ruleOf40Year1Pct >= 40 ? 'Above 40% benchmark' : 'Investing ahead of margin'}
            </div>
            <div className="text-xs text-slate-500 font-mono tabular-nums pt-0.5">
              Budget-implied CAC:{' '}
              {ue.impliedBlendedCac !== null ? formatCurrency(ue.impliedBlendedCac) : '—'}
            </div>
          </div>
        </div>
      </div>

      {/* 2D Sensitivity Matrix: Monthly Churn vs Gross Growth */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Growth vs. Churn Runway Sensitivity Matrix
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any cell to apply that Gross New MRR Growth & Monthly Churn combination to your
              live model.
            </p>
          </div>
          <span className="text-xs text-slate-500">
            Format: Runway / Break-Even Month
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-center text-xs font-mono tabular-nums">
            <thead>
              <tr>
                <th className="p-2.5 text-left font-sans text-slate-500 border-b border-slate-200">
                  Churn \ Growth
                </th>
                {matrix.growthDeltas.map((gd) => {
                  const gVal = Math.max(0, Number((inputs.mrrGrowthRatePct + gd).toFixed(1)));
                  return (
                    <th
                      key={gd}
                      className={`p-2.5 border-b border-slate-200 font-semibold ${
                        gd === 0 ? 'text-teal-800 bg-teal-50/50' : 'text-slate-700'
                      }`}
                    >
                      {gVal}%{gd === 0 ? ' (Now)' : ''}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {matrix.grid.map((row, rIdx) => {
                const cd = matrix.churnDeltas[rIdx];
                const cVal = Math.max(0, Number((inputs.monthlyChurnPct + cd).toFixed(2)));
                return (
                  <tr key={cd} className="border-b border-slate-100 last:border-b-0">
                    <td
                      className={`p-2.5 text-left font-semibold ${
                        cd === 0 ? 'text-teal-800 bg-teal-50/50' : 'text-slate-700'
                      }`}
                    >
                      {cVal}%{cd === 0 ? ' (Now)' : ''}
                    </td>
                    {row.map((cell, cIdx) => {
                      const isAlive = cell.runwayMonths === null;
                      const isDanger =
                        cell.runwayMonths !== null && cell.runwayMonths < 12;
                      const isWarn =
                        cell.runwayMonths !== null &&
                        cell.runwayMonths >= 12 &&
                        cell.runwayMonths < 20;

                      let cellTone = 'bg-slate-50 text-slate-800 hover:bg-slate-100';
                      if (isAlive) {
                        cellTone = 'bg-green-50/80 text-green-900 hover:bg-green-100/80';
                      } else if (isDanger) {
                        cellTone = 'bg-red-50/80 text-red-900 hover:bg-red-100/80';
                      } else if (isWarn) {
                        cellTone = 'bg-amber-50/80 text-amber-900 hover:bg-amber-100/80';
                      }

                      return (
                        <td key={cIdx} className="p-1">
                          <button
                            type="button"
                            onClick={() =>
                              onApplyGrowthAndChurn(cell.growthPct, cell.churnPct)
                            }
                            className={`w-full rounded-md px-2 py-2.5 transition-colors cursor-pointer ${cellTone} ${
                              cell.isCurrent
                                ? 'ring-2 ring-teal-700 ring-offset-1 font-semibold'
                                : ''
                            }`}
                          >
                            <div className="text-xs font-semibold">
                              {cell.runwayMonths === null
                                ? 'Default Alive'
                                : `${cell.runwayMonths.toFixed(1)} mo`}
                            </div>
                            <div className="text-[10px] opacity-75 mt-0.5">
                              {cell.breakEvenMonthIndex !== null
                                ? `BE: M${cell.breakEvenMonthIndex}`
                                : 'No BE'}
                            </div>
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
