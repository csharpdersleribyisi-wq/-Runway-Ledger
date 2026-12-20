import React, { useMemo } from 'react';
import { Check, Link2, Printer } from 'lucide-react';
import { ModelInputs, ModelSummary } from '../types/model';
import { buildBoardComparison } from '../lib/financialModel';
import { formatCurrency, formatMonthYear, formatSignedCurrency } from '../lib/formatters';
import { BoardCasesChart } from './Charts';

interface BoardViewProps {
  inputs: ModelInputs;
  summary: ModelSummary;
  onCopyShareLink: () => void;
  shareCopied: boolean;
}

function formatRunwayLabel(runwayMonths: number | null): string {
  if (runwayMonths === null) return 'Default Alive';
  return `${runwayMonths.toFixed(1)} mo`;
}

function formatMonthsDelta(upside: number | null, base: number | null, unit = 'mo'): string {
  if (upside === null && base === null) return 'Both Default Alive';
  if (upside === null && base !== null) return 'Reaches Default Alive';
  if (upside !== null && base === null) return `${upside.toFixed(1)} ${unit}`;
  const diff = (upside || 0) - (base || 0);
  if (Math.abs(diff) < 0.05) return '0.0 mo';
  return `${diff > 0 ? '+' : ''}${diff.toFixed(1)} ${unit}`;
}

export const BoardView: React.FC<BoardViewProps> = ({
  inputs,
  summary,
  onCopyShareLink,
  shareCopied,
}) => {
  const cases = useMemo(() => buildBoardComparison(inputs), [inputs]);
  const { downside, base, upside } = cases;

  const startLabel = formatMonthYear(inputs.startYear, inputs.startMonth, 0).full;
  const endLabel =
    summary.months[summary.months.length - 1]?.dateLabel ||
    formatMonthYear(inputs.startYear, inputs.startMonth, inputs.horizonMonths - 1).full;

  const activeEvents = inputs.cashEvents
    .filter((e) => e.enabled)
    .sort((a, b) => a.month - b.month);
  const activeHires = inputs.hires.filter((h) => h.enabled && h.count > 0);
  const totalHeadcountPlanned = activeHires.reduce((sum, h) => sum + h.count, 0);

  const month12Base = base.summary.months[Math.min(11, base.summary.months.length - 1)];
  const month12Down = downside.summary.months[Math.min(11, downside.summary.months.length - 1)];
  const month12Up = upside.summary.months[Math.min(11, upside.summary.months.length - 1)];

  const arrDelta = upside.summary.endingArrAtHorizon - base.summary.endingArrAtHorizon;
  const cashDelta = upside.summary.endingCashAtHorizon - base.summary.endingCashAtHorizon;
  const m12MrrDelta = month12Up.endingMrr - month12Base.endingMrr;
  const burnDelta = upside.summary.peakNetBurn - base.summary.peakNetBurn;
  const ltvCacDelta =
    Number.isFinite(upside.summary.unitEconomics.ltvCacRatio) &&
    Number.isFinite(base.summary.unitEconomics.ltvCacRatio)
      ? upside.summary.unitEconomics.ltvCacRatio - base.summary.unitEconomics.ltvCacRatio
      : null;

  return (
    <div className="space-y-6">
      {/* Executive Header Card */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <div className="text-xs font-medium uppercase tracking-wider text-teal-700">
              Board & Investor Briefing
            </div>
            <h1 className="mt-1 text-xl font-bold text-slate-900 font-display">
              {inputs.scenarioName} — {inputs.horizonMonths}-Month Financial Plan
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Horizon: {startLabel} – {endLabel} · Starting Cash{' '}
              <span className="font-mono font-medium text-slate-800">
                {formatCurrency(inputs.startingCash)}
              </span>{' '}
              · Starting MRR{' '}
              <span className="font-mono font-medium text-slate-800">
                {formatCurrency(inputs.startingMrr)}
              </span>{' '}
              · Billing Mix{' '}
              <span className="font-mono font-medium text-slate-800">
                {inputs.annualPrepaySharePct}% annual / {100 - inputs.annualPrepaySharePct}% monthly
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2" data-print-hide="true">
            <button
              type="button"
              onClick={onCopyShareLink}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {shareCopied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-green-600" />
                  <span className="text-green-700">Link Copied</span>
                </>
              ) : (
                <>
                  <Link2 className="h-3.5 w-3.5" />
                  <span>Copy Share Link</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print / Save PDF</span>
            </button>
          </div>
        </div>

        {/* Executive Key Takeaways Row */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-4">
            <div className="text-xs text-slate-500">Base Zero-Cash Runway</div>
            <div className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
              {formatRunwayLabel(base.summary.runwayMonths)}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">
              Downside: {formatRunwayLabel(downside.summary.runwayMonths)} · Upside:{' '}
              {formatRunwayLabel(upside.summary.runwayMonths)}
            </div>
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-4">
            <div className="text-xs text-slate-500">Operating Break-Even</div>
            <div className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
              {base.summary.breakEvenMonthIndex
                ? `M${base.summary.breakEvenMonthIndex} (${base.summary.breakEvenDateLabel})`
                : 'Beyond 120 mo'}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">
              Accrual gross profit covers Total OpEx
            </div>
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-4">
            <div className="text-xs text-slate-500">M{inputs.horizonMonths} ARR Target</div>
            <div className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
              {formatCurrency(base.summary.endingArrAtHorizon, true)}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500 font-mono tabular-nums">
              Range: {formatCurrency(downside.summary.endingArrAtHorizon, true)} –{' '}
              {formatCurrency(upside.summary.endingArrAtHorizon, true)}
            </div>
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-4">
            <div className="text-xs text-slate-500">M1 Prepay Working Capital</div>
            <div className="mt-1 font-mono text-lg font-semibold text-teal-800 tabular-nums">
              {formatSignedCurrency(base.summary.months[0].workingCapitalBoost)}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500 font-mono tabular-nums">
              M1 Cash Collected: {formatCurrency(base.summary.months[0].cashCollected)}
            </div>
          </div>
        </div>
      </section>

      {/* Base vs Upside vs Downside KPI Diff Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Base vs. Upside vs. Downside KPI Comparison
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Stress-testing growth, churn, expansion, and annual prepay collection share around your
            active Base Plan.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-right text-xs font-mono tabular-nums">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/90 font-sans text-[11px] font-semibold text-slate-600">
                <th className="py-3 pl-6 pr-3 text-left">Metric</th>
                <th className="py-3 px-4">
                  <div className="text-amber-700">Downside Case</div>
                  <div className="font-normal text-[10px] text-slate-500 mt-0.5">
                    {downside.description}
                  </div>
                </th>
                <th className="py-3 px-4 bg-teal-50/40">
                  <div className="text-teal-800">Base Plan (Current)</div>
                  <div className="font-normal text-[10px] text-slate-500 mt-0.5">
                    {inputs.mrrGrowthRatePct}% org · {inputs.monthlyChurnPct}% churn ·{' '}
                    {inputs.annualPrepaySharePct}% annual
                  </div>
                </th>
                <th className="py-3 px-4">
                  <div className="text-green-700">Upside Case</div>
                  <div className="font-normal text-[10px] text-slate-500 mt-0.5">
                    {upside.description}
                  </div>
                </th>
                <th className="py-3 pl-4 pr-6 text-slate-700">
                  <div>Upside vs. Base</div>
                  <div className="font-normal text-[10px] text-slate-500 mt-0.5">Delta</div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr className="hover:bg-slate-50/60">
                <td className="py-2.5 pl-6 pr-3 text-left font-sans font-medium text-slate-800">
                  Cash Runway
                </td>
                <td className="py-2.5 px-4 text-amber-700 font-medium">
                  {formatRunwayLabel(downside.summary.runwayMonths)}
                </td>
                <td className="py-2.5 px-4 bg-teal-50/30 font-semibold text-slate-900">
                  {formatRunwayLabel(base.summary.runwayMonths)}
                </td>
                <td className="py-2.5 px-4 text-green-700 font-medium">
                  {formatRunwayLabel(upside.summary.runwayMonths)}
                </td>
                <td className="py-2.5 pl-4 pr-6 text-teal-700">
                  {formatMonthsDelta(upside.summary.runwayMonths, base.summary.runwayMonths)}
                </td>
              </tr>

              <tr className="hover:bg-slate-50/60">
                <td className="py-2.5 pl-6 pr-3 text-left font-sans font-medium text-slate-800">
                  Zero-Cash Date
                </td>
                <td className="py-2.5 px-4 text-slate-700">
                  {downside.summary.zeroCashDateLabel
                    ? `${downside.summary.zeroCashDateLabel} (M${downside.summary.zeroCashMonthIndex})`
                    : 'Default Alive'}
                </td>
                <td className="py-2.5 px-4 bg-teal-50/30 font-semibold text-slate-900">
                  {base.summary.zeroCashDateLabel
                    ? `${base.summary.zeroCashDateLabel} (M${base.summary.zeroCashMonthIndex})`
                    : 'Default Alive'}
                </td>
                <td className="py-2.5 px-4 text-slate-700">
                  {upside.summary.zeroCashDateLabel
                    ? `${upside.summary.zeroCashDateLabel} (M${upside.summary.zeroCashMonthIndex})`
                    : 'Default Alive'}
                </td>
                <td className="py-2.5 pl-4 pr-6 text-slate-500">—</td>
              </tr>

              <tr className="hover:bg-slate-50/60">
                <td className="py-2.5 pl-6 pr-3 text-left font-sans font-medium text-slate-800">
                  Operating Break-Even Month
                </td>
                <td className="py-2.5 px-4 text-slate-700">
                  {downside.summary.breakEvenMonthIndex
                    ? `M${downside.summary.breakEvenMonthIndex} (${downside.summary.breakEvenDateLabel})`
                    : 'Not reached'}
                </td>
                <td className="py-2.5 px-4 bg-teal-50/30 font-semibold text-slate-900">
                  {base.summary.breakEvenMonthIndex
                    ? `M${base.summary.breakEvenMonthIndex} (${base.summary.breakEvenDateLabel})`
                    : 'Not reached'}
                </td>
                <td className="py-2.5 px-4 text-slate-700">
                  {upside.summary.breakEvenMonthIndex
                    ? `M${upside.summary.breakEvenMonthIndex} (${upside.summary.breakEvenDateLabel})`
                    : 'Not reached'}
                </td>
                <td className="py-2.5 pl-4 pr-6 text-teal-700">
                  {upside.summary.breakEvenMonthIndex !== null &&
                  base.summary.breakEvenMonthIndex !== null
                    ? `${upside.summary.breakEvenMonthIndex - base.summary.breakEvenMonthIndex > 0 ? '+' : ''}${upside.summary.breakEvenMonthIndex - base.summary.breakEvenMonthIndex} mo`
                    : '—'}
                </td>
              </tr>

              <tr className="hover:bg-slate-50/60">
                <td className="py-2.5 pl-6 pr-3 text-left font-sans font-medium text-slate-800">
                  Lowest Cash Valley
                </td>
                <td
                  className={`py-2.5 px-4 ${
                    downside.summary.lowestCash <= 0 ? 'text-red-600 font-medium' : 'text-slate-700'
                  }`}
                >
                  {formatCurrency(downside.summary.lowestCash, true)}
                </td>
                <td
                  className={`py-2.5 px-4 bg-teal-50/30 font-semibold ${
                    base.summary.lowestCash <= 0 ? 'text-red-600' : 'text-slate-900'
                  }`}
                >
                  {formatCurrency(base.summary.lowestCash, true)}
                </td>
                <td className="py-2.5 px-4 text-slate-700">
                  {formatCurrency(upside.summary.lowestCash, true)}
                </td>
                <td className="py-2.5 pl-4 pr-6 text-green-700">
                  {formatSignedCurrency(
                    upside.summary.lowestCash - base.summary.lowestCash,
                    true
                  )}
                </td>
              </tr>

              <tr className="hover:bg-slate-50/60">
                <td className="py-2.5 pl-6 pr-3 text-left font-sans font-medium text-slate-800">
                  Month 12 Ending MRR
                </td>
                <td className="py-2.5 px-4 text-slate-700">
                  {formatCurrency(month12Down.endingMrr, true)}
                </td>
                <td className="py-2.5 px-4 bg-teal-50/30 font-semibold text-slate-900">
                  {formatCurrency(month12Base.endingMrr, true)}
                </td>
                <td className="py-2.5 px-4 text-slate-700">
                  {formatCurrency(month12Up.endingMrr, true)}
                </td>
                <td className="py-2.5 pl-4 pr-6 text-green-700">
                  {formatSignedCurrency(m12MrrDelta, true)}
                </td>
              </tr>

              <tr className="hover:bg-slate-50/60">
                <td className="py-2.5 pl-6 pr-3 text-left font-sans font-medium text-slate-800">
                  Month {inputs.horizonMonths} Ending ARR
                </td>
                <td className="py-2.5 px-4 text-slate-700">
                  {formatCurrency(downside.summary.endingArrAtHorizon, true)}
                </td>
                <td className="py-2.5 px-4 bg-teal-50/30 font-semibold text-slate-900">
                  {formatCurrency(base.summary.endingArrAtHorizon, true)}
                </td>
                <td className="py-2.5 px-4 text-green-700 font-semibold">
                  {formatCurrency(upside.summary.endingArrAtHorizon, true)}
                </td>
                <td className="py-2.5 pl-4 pr-6 text-green-700 font-semibold">
                  {formatSignedCurrency(arrDelta, true)}
                </td>
              </tr>

              <tr className="hover:bg-slate-50/60">
                <td className="py-2.5 pl-6 pr-3 text-left font-sans font-medium text-slate-800">
                  Month {inputs.horizonMonths} Ending Cash
                </td>
                <td
                  className={`py-2.5 px-4 ${
                    downside.summary.endingCashAtHorizon <= 0 ? 'text-red-600' : 'text-slate-700'
                  }`}
                >
                  {formatCurrency(downside.summary.endingCashAtHorizon, true)}
                </td>
                <td
                  className={`py-2.5 px-4 bg-teal-50/30 font-semibold ${
                    base.summary.endingCashAtHorizon <= 0 ? 'text-red-600' : 'text-slate-900'
                  }`}
                >
                  {formatCurrency(base.summary.endingCashAtHorizon, true)}
                </td>
                <td className="py-2.5 px-4 text-slate-700">
                  {formatCurrency(upside.summary.endingCashAtHorizon, true)}
                </td>
                <td className="py-2.5 pl-4 pr-6 text-green-700">
                  {formatSignedCurrency(cashDelta, true)}
                </td>
              </tr>

              <tr className="hover:bg-slate-50/60">
                <td className="py-2.5 pl-6 pr-3 text-left font-sans font-medium text-slate-800">
                  Peak Monthly Net Burn
                </td>
                <td className="py-2.5 px-4 text-amber-700">
                  {formatCurrency(downside.summary.peakNetBurn, true)}
                </td>
                <td className="py-2.5 px-4 bg-teal-50/30 font-semibold text-slate-900">
                  {formatCurrency(base.summary.peakNetBurn, true)}
                </td>
                <td className="py-2.5 px-4 text-slate-700">
                  {formatCurrency(upside.summary.peakNetBurn, true)}
                </td>
                <td className="py-2.5 pl-4 pr-6 text-teal-700">
                  {formatSignedCurrency(burnDelta, true)}
                </td>
              </tr>

              <tr className="hover:bg-slate-50/60">
                <td className="py-2.5 pl-6 pr-3 text-left font-sans font-medium text-slate-800">
                  LTV : CAC Ratio
                </td>
                <td className="py-2.5 px-4 text-slate-700">
                  {Number.isFinite(downside.summary.unitEconomics.ltvCacRatio)
                    ? `${downside.summary.unitEconomics.ltvCacRatio.toFixed(1)}x`
                    : '∞'}
                </td>
                <td className="py-2.5 px-4 bg-teal-50/30 font-semibold text-slate-900">
                  {Number.isFinite(base.summary.unitEconomics.ltvCacRatio)
                    ? `${base.summary.unitEconomics.ltvCacRatio.toFixed(1)}x`
                    : '∞'}
                </td>
                <td className="py-2.5 px-4 text-green-700 font-medium">
                  {Number.isFinite(upside.summary.unitEconomics.ltvCacRatio)
                    ? `${upside.summary.unitEconomics.ltvCacRatio.toFixed(1)}x`
                    : '∞'}
                </td>
                <td className="py-2.5 pl-4 pr-6 text-green-700">
                  {ltvCacDelta !== null
                    ? `${ltvCacDelta >= 0 ? '+' : ''}${ltvCacDelta.toFixed(1)}x`
                    : '—'}
                </td>
              </tr>

              <tr className="hover:bg-slate-50/60">
                <td className="py-2.5 pl-6 pr-3 text-left font-sans font-medium text-slate-800">
                  Year 1 Burn Multiple
                </td>
                <td className="py-2.5 px-4 text-slate-700">
                  {downside.summary.unitEconomics.burnMultipleYear1 !== null
                    ? `${downside.summary.unitEconomics.burnMultipleYear1.toFixed(2)}x`
                    : 'n/a'}
                </td>
                <td className="py-2.5 px-4 bg-teal-50/30 font-semibold text-slate-900">
                  {base.summary.unitEconomics.burnMultipleYear1 !== null
                    ? `${base.summary.unitEconomics.burnMultipleYear1.toFixed(2)}x`
                    : 'n/a'}
                </td>
                <td className="py-2.5 px-4 text-slate-700">
                  {upside.summary.unitEconomics.burnMultipleYear1 !== null
                    ? `${upside.summary.unitEconomics.burnMultipleYear1.toFixed(2)}x`
                    : 'n/a'}
                </td>
                <td className="py-2.5 pl-4 pr-6 text-slate-500">—</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* 3-Case Cash Trajectory Comparison Chart */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Cash Balance Envelope: Downside vs. Base vs. Upside
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Shaded range illustrates ending cash sensitivity across operating scenarios over{' '}
              {inputs.horizonMonths} months.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 border-t-2 border-dashed border-green-600 inline-block" />
              Upside
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 bg-teal-700 inline-block" />
              Base Plan
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 border-t-2 border-dashed border-amber-600 inline-block" />
              Downside
            </span>
          </div>
        </div>

        <BoardCasesChart
          downsideMonths={downside.summary.months}
          baseMonths={base.summary.months}
          upsideMonths={upside.summary.months}
          startingCash={inputs.startingCash}
        />
      </section>

      {/* Planned Capital Events & Hiring Summary */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-slate-900">
            Scheduled Capital Raises & Cash Events ({activeEvents.length})
          </h3>
          {activeEvents.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500">
              No raises or one-off cash events are currently enabled in this scenario.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-slate-100 text-xs">
              {activeEvents.map((evt) => (
                <div key={evt.id} className="flex items-center justify-between py-2">
                  <div>
                    <div className="font-medium text-slate-800">{evt.label}</div>
                    <div className="text-[11px] text-slate-500">
                      Month {evt.month} ·{' '}
                      {evt.type === 'raise'
                        ? 'Equity / Debt Raise'
                        : evt.type === 'inflow'
                        ? 'One-Off Inflow'
                        : 'One-Off Outflow'}
                    </div>
                  </div>
                  <div
                    className={`font-mono font-semibold tabular-nums ${
                      evt.type === 'outflow' ? 'text-amber-700' : 'text-sky-700'
                    }`}
                  >
                    {evt.type === 'outflow' ? '-' : '+'}
                    {formatCurrency(evt.amount)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-slate-900">
            Hiring Schedule Summary ({totalHeadcountPlanned} Total Headcount)
          </h3>
          <div className="mt-3 divide-y divide-slate-100 text-xs">
            {activeHires.slice(0, 8).map((h) => (
              <div key={h.id} className="flex items-center justify-between py-2">
                <div>
                  <div className="font-medium text-slate-800">
                    {h.count}× {h.role}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {h.department} · Starts M{h.startMonth}
                    {inputs.gtmLinkEnabled && (h.monthlyNewMrrQuota || 0) > 0
                      ? ` · ${formatCurrency(h.monthlyNewMrrQuota || 0)}/mo quota`
                      : ''}
                  </div>
                </div>
                <div className="font-mono text-slate-700 tabular-nums">
                  {formatCurrency(h.annualSalary, true)}/yr
                </div>
              </div>
            ))}
            {activeHires.length > 8 && (
              <div className="pt-2 text-[11px] text-slate-500">
                + {activeHires.length - 8} additional hiring lines
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
