import React, { useMemo, useState } from 'react';
import { ModelInputs, MonthlyProjection } from '../types/model';
import { buildCohortRetentionMatrix } from '../lib/financialModel';
import { formatCurrency } from '../lib/formatters';
import { CohortRetentionCurveChart } from './Charts';

interface CohortRetentionPanelProps {
  inputs: ModelInputs;
  months: MonthlyProjection[];
}

type HeatmapMetric = 'ndr' | 'logo' | 'mrr';

function getCellTone(metric: HeatmapMetric, ndrPct: number, logoPct: number): string {
  if (metric === 'logo') {
    if (logoPct >= 95) return 'bg-teal-700 text-white';
    if (logoPct >= 88) return 'bg-teal-600/85 text-white';
    if (logoPct >= 80) return 'bg-teal-100 text-teal-950';
    if (logoPct >= 70) return 'bg-amber-100 text-amber-950';
    return 'bg-red-100 text-red-900';
  }
  // NDR & MRR shade by NDR health
  if (ndrPct >= 110) return 'bg-teal-800 text-white';
  if (ndrPct >= 100) return 'bg-teal-600/90 text-white';
  if (ndrPct >= 92) return 'bg-teal-100 text-teal-950';
  if (ndrPct >= 82) return 'bg-amber-100 text-amber-950';
  return 'bg-red-100 text-red-900';
}

export const CohortRetentionPanel: React.FC<CohortRetentionPanelProps> = ({
  inputs,
  months,
}) => {
  const [metric, setMetric] = useState<HeatmapMetric>('ndr');

  const summary = useMemo(
    () => buildCohortRetentionMatrix(inputs, months),
    [inputs, months]
  );

  const ageHeaders = Array.from({ length: 12 }, (_, i) => `M${i}`);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Cohort Retention Heatmap & Logo Churn Curves
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Simulated 12-month customer cohorts derived from live churn, expansion, and segment mix
            assumptions (with tenure stabilization).
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          {(
            [
              { id: 'ndr', label: 'NDR (%)' },
              { id: 'logo', label: 'Logo Retention (%)' },
              { id: 'mrr', label: 'Cohort MRR ($)' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setMetric(opt.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                metric === opt.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Cohort KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-4 py-3">
          <div className="text-xs font-medium text-slate-500">M12 Logo Retention</div>
          <div className="mt-1 text-2xl font-mono font-semibold text-slate-900 tabular-nums">
            {summary.m12LogoRetentionPct.toFixed(1)}%
          </div>
          <div className="text-[11px] text-slate-500">
            Benchmark top-decile SaaS: ~90.4%
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-4 py-3">
          <div className="text-xs font-medium text-slate-500">M12 Cohort NDR</div>
          <div
            className={`mt-1 text-2xl font-mono font-semibold tabular-nums ${
              summary.m12NdrPct >= 100 ? 'text-green-700' : 'text-amber-700'
            }`}
          >
            {summary.m12NdrPct.toFixed(1)}%
          </div>
          <div className="text-[11px] text-slate-500">
            {summary.m12NdrPct >= 100
              ? 'Expansion outpaces churn'
              : 'Net contraction by month 12'}
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-4 py-3">
          <div className="text-xs font-medium text-slate-500">Blended Logo Churn / mo</div>
          <div className="mt-1 text-2xl font-mono font-semibold text-slate-900 tabular-nums">
            {summary.avgMonthlyLogoChurnPct.toFixed(2)}%
          </div>
          <div className="text-[11px] text-slate-500">
            {inputs.segmentedRevenueEnabled
              ? `Weighted Self-Serve & Enterprise mix`
              : `Single-tier churn input`}
          </div>
        </div>
      </div>

      {/* Live Logo Churn & NDR Retention Curve Chart */}
      <div className="rounded-lg border border-slate-200/90 bg-slate-50/40 p-4 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-slate-800">Retention & Churn Decay Curves (M0–M11)</span>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-3 bg-teal-700 inline-block" />
              Blended NDR %
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-3 bg-sky-600 inline-block" />
              Blended Logo %
            </span>
            {inputs.segmentedRevenueEnabled && (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-3 bg-indigo-500 inline-block" />
                  Enterprise Logo %
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-3 bg-amber-600 inline-block" />
                  Self-Serve Logo %
                </span>
              </>
            )}
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0 w-3 border-t-2 border-dashed border-slate-400 inline-block" />
              Benchmark
            </span>
          </div>
        </div>
        <CohortRetentionCurveChart
          curve={summary.curve}
          segmentedEnabled={inputs.segmentedRevenueEnabled}
        />
      </div>

      {/* 12x12 Heatmap Table */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-slate-800">
            Monthly Acquisition Cohort Triangle
          </span>
          <div className="flex items-center gap-2 text-[11px] text-slate-500">
            <span>Low</span>
            <span className="inline-flex overflow-hidden rounded border border-slate-200">
              <span className="h-3 w-4 bg-red-100" />
              <span className="h-3 w-4 bg-amber-100" />
              <span className="h-3 w-4 bg-teal-100" />
              <span className="h-3 w-4 bg-teal-600/90" />
              <span className="h-3 w-4 bg-teal-800" />
            </span>
            <span>High</span>
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full border-collapse text-center text-[11px] font-mono tabular-nums">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 font-sans font-semibold text-slate-500">
                <th className="sticky left-0 z-10 bg-slate-50 py-2 pl-3 pr-2 text-left whitespace-nowrap">
                  Cohort
                </th>
                <th className="py-2 px-2 text-right whitespace-nowrap border-r border-slate-200">
                  Start MRR
                </th>
                {ageHeaders.map((h) => (
                  <th key={h} className="py-2 px-1.5 min-w-[54px]">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {summary.cohorts.map((row) => (
                <tr key={row.cohortIndex}>
                  <td className="sticky left-0 z-10 bg-white py-1.5 pl-3 pr-2 text-left font-sans font-medium text-slate-800 whitespace-nowrap">
                    {row.label}
                    <span className="ml-1.5 font-mono text-[10px] font-normal text-slate-400">
                      {row.startingCustomers} accts
                    </span>
                  </td>
                  <td className="py-1.5 px-2 text-right text-slate-600 border-r border-slate-200 bg-white whitespace-nowrap">
                    {formatCurrency(row.startingMrr, true)}
                  </td>
                  {row.cells.map((cell) => {
                    if (cell.calendarMonthIndex === null) {
                      return (
                        <td
                          key={`${row.cohortIndex}-${cell.ageMonth}`}
                          className="p-0.5 bg-slate-50/60"
                        >
                          <div className="h-7 rounded-xs flex items-center justify-center text-slate-300">
                            ·
                          </div>
                        </td>
                      );
                    }
                    const tone = getCellTone(metric, cell.ndrPct, cell.logoRetentionPct);
                    const display =
                      metric === 'ndr'
                        ? `${cell.ndrPct.toFixed(0)}%`
                        : metric === 'logo'
                        ? `${cell.logoRetentionPct.toFixed(0)}%`
                        : formatCurrency(cell.retainedMrr, true);

                    return (
                      <td key={`${row.cohortIndex}-${cell.ageMonth}`} className="p-0.5">
                        <div
                          className={`h-7 rounded-xs flex items-center justify-center font-medium transition-opacity hover:opacity-85 ${tone}`}
                          title={`${row.label} @ M${cell.ageMonth}: ${cell.retainedCustomers}/${row.startingCustomers} logos (${cell.logoRetentionPct.toFixed(1)}%) · ${formatCurrency(cell.retainedMrr)} MRR (${cell.ndrPct.toFixed(1)}% NDR)`}
                        >
                          {display}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
