import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarCheck,
  Check,
  CheckSquare,
  FileSpreadsheet,
  RefreshCw,
  RotateCcw,
  Square,
} from 'lucide-react';
import {
  ModelInputs,
  ModelSummary,
  MonthOverride,
  MonthlyCloseState,
} from '../types/model';
import {
  DEFAULT_CLOSE_CHECKLIST,
  computeRollingReforecast,
} from '../lib/financialModel';
import { buildSampleActualsCsv, parseActualsCsv } from '../lib/actualsCsv';
import { formatCurrency, formatSignedCurrency } from '../lib/formatters';
import { ActualVsPlanChart } from './Charts';

interface BudgetVsActualsPanelProps {
  inputs: ModelInputs;
  summary: ModelSummary;
  monthlyCloseState: MonthlyCloseState;
  onUpdateCloseState: (next: MonthlyCloseState) => void;
  onUpdateOverride: (monthIndex: number, patch: MonthOverride | null) => void;
  onImportOverrides: (
    overrides: Record<number, MonthOverride>,
    calibratedOrganicGrowthPct?: number
  ) => void;
  onApplyReforecast: (patch: Partial<ModelInputs>) => void;
}

type BvaMetric = 'mrr' | 'opex' | 'cash';

export const BudgetVsActualsPanel: React.FC<BudgetVsActualsPanelProps> = ({
  inputs,
  summary,
  monthlyCloseState,
  onUpdateCloseState,
  onUpdateOverride,
  onImportOverrides,
  onApplyReforecast,
}) => {
  const [bvaMetric, setBvaMetric] = useState<BvaMetric>('mrr');
  const [reforecastAppliedNotice, setReforecastAppliedNotice] = useState(false);
  const [closeNotice, setCloseNotice] = useState<string | null>(null);

  const months = summary.months;

  const reforecast = useMemo(
    () => computeRollingReforecast(inputs, summary),
    [inputs, summary]
  );

  const actualRows = useMemo(
    () => months.filter((m) => m.isActual || m.hasOverride),
    [months]
  );

  const bvaStats = useMemo(() => {
    if (actualRows.length === 0) {
      return {
        cumMrrVar: null,
        cumOpexVar: null,
        latestCashVar: null,
        latestMrrPct: null,
        latestOpexPct: null,
        latestMonthIndex: null,
      };
    }

    let cumMrrVar = 0;
    let cumOpexVar = 0;
    for (const r of actualRows) {
      cumMrrVar += r.endingMrr - r.baselineEndingMrr;
      cumOpexVar += r.totalOpex - r.baselineTotalOpex;
    }
    const last = actualRows[actualRows.length - 1];
    const latestCashVar = last.endingCash - last.baselineEndingCash;
    const latestMrrPct =
      last.baselineEndingMrr > 0
        ? ((last.endingMrr - last.baselineEndingMrr) / last.baselineEndingMrr) * 100
        : 0;
    const latestOpexPct =
      last.baselineTotalOpex > 0
        ? ((last.totalOpex - last.baselineTotalOpex) / last.baselineTotalOpex) * 100
        : 0;

    return {
      cumMrrVar,
      cumOpexVar,
      latestCashVar,
      latestMrrPct,
      latestOpexPct,
      latestMonthIndex: last.monthIndex,
    };
  }, [actualRows]);

  const materialVariances = useMemo(() => {
    return actualRows
      .map((m) => {
        const mrrPct =
          m.baselineEndingMrr > 0
            ? ((m.endingMrr - m.baselineEndingMrr) / m.baselineEndingMrr) * 100
            : 0;
        const opexPct =
          m.baselineTotalOpex > 0
            ? ((m.totalOpex - m.baselineTotalOpex) / m.baselineTotalOpex) * 100
            : 0;
        const cashPct =
          Math.abs(m.baselineEndingCash) > 0
            ? ((m.endingCash - m.baselineEndingCash) / Math.abs(m.baselineEndingCash)) * 100
            : 0;
        const maxAbsPct = Math.max(Math.abs(mrrPct), Math.abs(opexPct), Math.abs(cashPct));
        return {
          month: m,
          mrrDiff: m.endingMrr - m.baselineEndingMrr,
          opexDiff: m.totalOpex - m.baselineTotalOpex,
          cashDiff: m.endingCash - m.baselineEndingCash,
          mrrPct,
          opexPct,
          cashPct,
          isMaterial: maxAbsPct >= 5,
        };
      })
      .sort((a, b) => b.month.monthIndex - a.month.monthIndex);
  }, [actualRows]);

  const closeMonthIndex = Math.max(
    1,
    Math.min(months.length, monthlyCloseState.closeMonthIndex || 1)
  );
  const closeMonthRow = months[closeMonthIndex - 1] || months[0];
  const completedChecklistCount = monthlyCloseState.checklist.filter((c) => c.completed).length;

  const handleLoadSampleActuals = () => {
    const sampleCsv = buildSampleActualsCsv(months);
    const parsed = parseActualsCsv(sampleCsv, months, inputs.startingMrr);
    if (Object.keys(parsed.suggestedOverrides).length > 0) {
      onImportOverrides(parsed.suggestedOverrides);
      const maxSampleMonth = Math.max(
        ...Object.keys(parsed.suggestedOverrides).map((k) => Number(k))
      );
      onUpdateCloseState({
        ...monthlyCloseState,
        closeMonthIndex: Math.min(months.length, maxSampleMonth + 1),
        lastClosedAt: new Date().toISOString(),
      });
    }
  };

  const handleToggleChecklistItem = (id: string) => {
    onUpdateCloseState({
      ...monthlyCloseState,
      checklist: monthlyCloseState.checklist.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item
      ),
    });
  };

  const handleResetChecklist = () => {
    onUpdateCloseState({
      ...monthlyCloseState,
      checklist: DEFAULT_CLOSE_CHECKLIST.map((item) => ({ ...item, completed: false })),
    });
  };

  const handleCloseMonthAndAdvance = () => {
    const existing = inputs.monthOverrides[closeMonthIndex] || {};
    onUpdateOverride(closeMonthIndex, {
      ...existing,
      isActual: true,
    });
    const nextMonth = Math.min(months.length, closeMonthIndex + 1);
    onUpdateCloseState({
      closeMonthIndex: nextMonth,
      checklist: DEFAULT_CLOSE_CHECKLIST.map((item) => ({ ...item, completed: false })),
      lastClosedAt: new Date().toISOString(),
    });
    setCloseNotice(
      `Closed M${closeMonthIndex} (${closeMonthRow?.dateLabel || ''}) and advanced close cycle to M${nextMonth}.`
    );
    window.setTimeout(() => setCloseNotice(null), 3500);
  };

  const handleApplyReforecastClick = () => {
    onApplyReforecast({
      mrrGrowthRatePct: reforecast.recommendedGrowthPct,
      baseMonthlyOpex: reforecast.recommendedBaseOpex,
      monthlyMarketingSpend: reforecast.recommendedMarketingFloor,
    });
    setReforecastAppliedNotice(true);
    window.setTimeout(() => setReforecastAppliedNotice(false), 3200);
  };

  const reforecastMatchesCurrent =
    Math.abs(reforecast.recommendedGrowthPct - inputs.mrrGrowthRatePct) < 0.05 &&
    Math.abs(reforecast.recommendedBaseOpex - inputs.baseMonthlyOpex) < 1 &&
    Math.abs(reforecast.recommendedMarketingFloor - inputs.monthlyMarketingSpend) < 1;

  const formatRunwayLabel = (r: number | null) =>
    r === null ? 'Default Alive' : `${r.toFixed(1)} mo`;

  return (
    <div className="space-y-6">
      {/* 1. BvA Variance Summary & Actual vs. Plan Chart */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Budget vs. Actuals (BvA) Variance Dashboard
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {actualRows.length > 0
                ? `Closed actuals active through M${bvaStats.latestMonthIndex} · Comparing Original Formula Plan vs. Closed Actuals & Rolling Re-Forecast`
                : 'Log actuals or load sample closed months to reconcile MRR, OpEx, and Cash variance against your original formula plan.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {actualRows.length === 0 && (
              <button
                type="button"
                onClick={handleLoadSampleActuals}
                className="inline-flex items-center gap-1.5 rounded-lg border border-teal-700 bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-900 hover:bg-teal-100 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                <span>Load Sample 4-Month Actuals</span>
              </button>
            )}

            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              {(
                [
                  { id: 'mrr', label: 'MRR' },
                  { id: 'opex', label: 'Total OpEx' },
                  { id: 'cash', label: 'Ending Cash' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setBvaMetric(tab.id)}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    bvaMetric === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 4-Metric BvA Summary Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="text-[11px] font-medium text-slate-500">Closed Months</div>
            <div className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
              {actualRows.length} / {months.length} mo
            </div>
            <div className="mt-0.5 text-[11px] text-slate-600">
              Next close: <span className="font-mono font-medium">M{closeMonthIndex}</span> ·{' '}
              {materialVariances.filter((v) => v.isMaterial).length} material (&gt;5%)
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="text-[11px] font-medium text-slate-500">Cumulative MRR Variance</div>
            <div
              className={`mt-1 font-mono text-lg font-semibold tabular-nums ${
                bvaStats.cumMrrVar === null
                  ? 'text-slate-400'
                  : bvaStats.cumMrrVar >= 0
                  ? 'text-green-700'
                  : 'text-red-600'
              }`}
            >
              {bvaStats.cumMrrVar !== null ? formatSignedCurrency(bvaStats.cumMrrVar) : '—'}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-600 font-mono tabular-nums">
              {bvaStats.latestMrrPct !== null ? (
                <>
                  M{bvaStats.latestMonthIndex}: {bvaStats.latestMrrPct >= 0 ? '+' : ''}
                  {bvaStats.latestMrrPct.toFixed(1)}% ({bvaStats.latestMrrPct >= 0 ? 'Ahead' : 'Behind'})
                </>
              ) : (
                <span className="font-sans">No actual MRR logged yet</span>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="text-[11px] font-medium text-slate-500">Cumulative OpEx Variance</div>
            <div
              className={`mt-1 font-mono text-lg font-semibold tabular-nums ${
                bvaStats.cumOpexVar === null
                  ? 'text-slate-400'
                  : bvaStats.cumOpexVar <= 0
                  ? 'text-green-700'
                  : 'text-amber-700'
              }`}
            >
              {bvaStats.cumOpexVar !== null ? formatSignedCurrency(bvaStats.cumOpexVar) : '—'}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-600 font-mono tabular-nums">
              {bvaStats.latestOpexPct !== null ? (
                <>
                  M{bvaStats.latestMonthIndex}: {bvaStats.latestOpexPct >= 0 ? '+' : ''}
                  {bvaStats.latestOpexPct.toFixed(1)}% (
                  {bvaStats.cumOpexVar !== null && bvaStats.cumOpexVar <= 0
                    ? 'Favorable'
                    : 'Over plan'}
                  )
                </>
              ) : (
                <span className="font-sans">No actual OpEx logged yet</span>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="text-[11px] font-medium text-slate-500">Latest Cash Variance</div>
            <div
              className={`mt-1 font-mono text-lg font-semibold tabular-nums ${
                bvaStats.latestCashVar === null
                  ? 'text-slate-400'
                  : bvaStats.latestCashVar >= 0
                  ? 'text-green-700'
                  : 'text-red-600'
              }`}
            >
              {bvaStats.latestCashVar !== null
                ? formatSignedCurrency(bvaStats.latestCashVar)
                : '—'}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-600">
              {bvaStats.latestMonthIndex !== null
                ? `Bank balance vs. plan at M${bvaStats.latestMonthIndex}`
                : 'Mark a month Actual in table below'}
            </div>
          </div>
        </div>

        {/* Chart */}
        <ActualVsPlanChart months={months} metric={bvaMetric} />

        {/* Legend */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-3 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 bg-slate-900 inline-block" />
              Closed Actuals
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 bg-teal-700 inline-block" />
              Rolling Re-Forecast
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 border-t-2 border-dashed border-slate-400 inline-block" />
              Original Formula Plan
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-teal-700/15 inline-block" />
              Plan Variance Band
            </span>
          </div>
          <span className="text-[11px] text-slate-500">
            Hover chart points to inspect % delta and variance notes.
          </span>
        </div>
      </section>

      {/* 2. Rolling Re-Forecast + Monthly Close Checklist */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Rolling Re-Forecast Card */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Rolling Re-Forecast Calibration
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Recalibrates forward organic MRR growth and OpEx run-rate from trailing closed
                  actuals.
                </p>
              </div>
              <span className="text-xs font-mono font-medium text-slate-600 tabular-nums">
                {reforecast.closedMonthsCount > 0
                  ? `${reforecast.closedMonthsCount} closed mo`
                  : 'Awaiting actuals'}
              </span>
            </div>

            {/* Original Plan vs Re-Forecast Comparison Table */}
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full border-collapse text-xs font-mono tabular-nums">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 font-sans text-[11px] font-semibold text-slate-500">
                    <th className="py-2 px-3 text-left">Metric</th>
                    <th className="py-2 px-3 text-right">Original Plan</th>
                    <th className="py-2 px-3 text-right">Calibrated Forecast</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-2 px-3 font-sans text-slate-600">Cash Runway</td>
                    <td className="py-2 px-3 text-right text-slate-700">
                      {formatRunwayLabel(reforecast.originalPlanRunwayMonths)}
                    </td>
                    <td className="py-2 px-3 text-right font-semibold text-teal-800">
                      {formatRunwayLabel(reforecast.reforecastRunwayMonths)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-sans text-slate-600">Break-Even Month</td>
                    <td className="py-2 px-3 text-right text-slate-700">
                      {summary.breakEvenMonthIndex !== null
                        ? `M${summary.breakEvenMonthIndex}`
                        : 'Not reached'}
                    </td>
                    <td className="py-2 px-3 text-right font-semibold text-slate-900">
                      {reforecast.reforecastBreakEvenMonth !== null
                        ? `M${reforecast.reforecastBreakEvenMonth}`
                        : 'Not reached'}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-sans text-slate-600">
                      M{inputs.horizonMonths} ARR
                    </td>
                    <td className="py-2 px-3 text-right text-slate-700">
                      {formatCurrency(reforecast.originalPlanEndingArr, true)}
                    </td>
                    <td className="py-2 px-3 text-right font-semibold text-slate-900">
                      {formatCurrency(reforecast.reforecastEndingArr, true)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-sans text-slate-600">
                      M{inputs.horizonMonths} Ending Cash
                    </td>
                    <td className="py-2 px-3 text-right text-slate-700">
                      {formatCurrency(reforecast.originalPlanEndingCash, true)}
                    </td>
                    <td className="py-2 px-3 text-right font-semibold text-slate-900">
                      {formatCurrency(reforecast.reforecastEndingCash, true)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Recommended Driver Adjustments */}
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-2 text-xs">
              <div className="font-semibold text-slate-800">
                Trailing Observed Run-Rate Drivers
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono tabular-nums">
                <div>
                  <div className="font-sans text-[11px] text-slate-500">Organic Growth</div>
                  <div className="text-slate-900 font-medium">
                    {inputs.mrrGrowthRatePct.toFixed(1)}% →{' '}
                    <span className="text-teal-800 font-semibold">
                      {reforecast.recommendedGrowthPct.toFixed(1)}%
                    </span>
                  </div>
                </div>
                <div>
                  <div className="font-sans text-[11px] text-slate-500">Fixed OpEx</div>
                  <div className="text-slate-900 font-medium">
                    {formatCurrency(inputs.baseMonthlyOpex, true)} →{' '}
                    <span className="text-teal-800 font-semibold">
                      {formatCurrency(reforecast.recommendedBaseOpex, true)}
                    </span>
                  </div>
                </div>
                <div>
                  <div className="font-sans text-[11px] text-slate-500">S&M Floor</div>
                  <div className="text-slate-900 font-medium">
                    {formatCurrency(inputs.monthlyMarketingSpend, true)} →{' '}
                    <span className="text-teal-800 font-semibold">
                      {formatCurrency(reforecast.recommendedMarketingFloor, true)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <span className="text-xs text-slate-500">
              {reforecast.trailingOpexRatio !== null
                ? `Observed OpEx ratio: ${(reforecast.trailingOpexRatio * 100).toFixed(0)}% of plan`
                : 'Blends current assumptions 50/50 with trailing actuals'}
            </span>
            <button
              type="button"
              disabled={reforecast.closedMonthsCount === 0 || reforecastMatchesCurrent}
              onClick={handleApplyReforecastClick}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {reforecastAppliedNotice ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Re-Forecast Applied</span>
                </>
              ) : (
                <>
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Apply Rolling Re-Forecast</span>
                </>
              )}
            </button>
          </div>
        </section>

        {/* Monthly Close Checklist & Material Variance Notes */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Monthly Close Checklist & Variance Notes
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Track close steps and document material variances (&gt;5%) before board reporting.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="close-month-select" className="text-xs text-slate-500">
                Close target
              </label>
              <select
                id="close-month-select"
                value={closeMonthIndex}
                onChange={(e) =>
                  onUpdateCloseState({
                    ...monthlyCloseState,
                    closeMonthIndex: Number(e.target.value),
                  })
                }
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-mono font-medium text-slate-900 focus:border-teal-700 focus:outline-none"
              >
                {months.map((m) => (
                  <option key={m.monthIndex} value={m.monthIndex}>
                    M{String(m.monthIndex).padStart(2, '0')} · {m.shortDateLabel}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {closeNotice && (
            <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-xs text-green-800">
              <Check className="h-3.5 w-3.5 shrink-0" />
              <span>{closeNotice}</span>
            </div>
          )}

          {/* 5-step close checklist */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
              <span>
                Close steps for M{closeMonthIndex} ({closeMonthRow?.dateLabel})
              </span>
              <span className="font-mono font-medium text-slate-700 tabular-nums">
                {completedChecklistCount}/{monthlyCloseState.checklist.length} complete
              </span>
            </div>
            {monthlyCloseState.checklist.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleToggleChecklistItem(item.id)}
                className="w-full flex items-center gap-2.5 rounded-lg border border-slate-200/80 bg-slate-50/50 px-3 py-2 text-left text-xs transition-colors hover:bg-slate-100/80 cursor-pointer"
              >
                {item.completed ? (
                  <CheckSquare className="h-4 w-4 text-teal-700 shrink-0" />
                ) : (
                  <Square className="h-4 w-4 text-slate-400 shrink-0" />
                )}
                <span
                  className={
                    item.completed ? 'line-through text-slate-400' : 'text-slate-800 font-medium'
                  }
                >
                  {item.label}
                </span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={handleResetChecklist}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Checklist</span>
            </button>

            <button
              type="button"
              onClick={handleCloseMonthAndAdvance}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
            >
              <CalendarCheck className="h-3.5 w-3.5" />
              <span>Close M{closeMonthIndex} & Advance</span>
            </button>
          </div>

          {/* Material Variance Notes */}
          <div className="border-t border-slate-200 pt-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold text-slate-800">
                Variance Explanations & Close Notes
              </h4>
              <span className="text-[11px] text-slate-500">Auto-flags &gt;5% variance</span>
            </div>

            {materialVariances.length === 0 ? (
              <p className="text-xs text-slate-500">
                Close M{closeMonthIndex} or edit a month in the ledger below to attach variance
                explanations.
              </p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {materialVariances.map(({ month, mrrPct, opexPct, isMaterial }) => {
                  const ov = inputs.monthOverrides[month.monthIndex] || {};
                  return (
                    <div
                      key={month.monthIndex}
                      className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <div className="flex items-center gap-1.5 font-medium text-slate-900">
                          <span className="font-mono text-slate-500">
                            M{String(month.monthIndex).padStart(2, '0')}
                          </span>
                          <span>{month.shortDateLabel}</span>
                          {isMaterial && (
                            <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                              <AlertTriangle className="h-3 w-3" />
                              Material variance (&gt;5%)
                            </span>
                          )}
                        </div>
                        <div className="font-mono tabular-nums text-slate-600">
                          MRR {mrrPct >= 0 ? '+' : ''}
                          {mrrPct.toFixed(1)}% · OpEx {opexPct >= 0 ? '+' : ''}
                          {opexPct.toFixed(1)}%
                        </div>
                      </div>
                      <input
                        type="text"
                        aria-label={`Variance note for Month ${month.monthIndex}`}
                        placeholder="Add board/close variance note (e.g., Enterprise pull-forward, delayed hire)..."
                        value={ov.note || ''}
                        onChange={(e) =>
                          onUpdateOverride(month.monthIndex, {
                            ...ov,
                            isActual: ov.isActual ?? true,
                            note: e.target.value,
                          })
                        }
                        className="w-full rounded border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-800 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none"
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
