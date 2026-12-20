import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  Link2,
  Plus,
  Presentation,
  Printer,
  RotateCcw,
} from 'lucide-react';
import { BoardStressConfig, CashEvent, ModelInputs, ModelSummary, SavedScenario } from '../types/model';
import {
  DEFAULT_BOARD_STRESS,
  buildBoardComparison,
  buildCashWaterfall,
  buildExitWaterfall,
  calculateRaiseSizing,
  generateInvestorUpdateMarkdown,
} from '../lib/financialModel';
import { formatCurrency, formatMonthYear, formatSignedCurrency } from '../lib/formatters';
import { BoardCasesChart, CashWaterfallChart } from './Charts';
import { ScenarioSandboxPanel } from './ScenarioSandboxPanel';
import { BoardSlideDeckModal } from './BoardSlideDeckModal';

interface BoardViewProps {
  inputs: ModelInputs;
  summary: ModelSummary;
  survivalProbabilityPct?: number;
  savedScenarios: SavedScenario[];
  onCopyShareLink: () => void;
  shareCopied: boolean;
  onUpdateStress: (stress: BoardStressConfig) => void;
  onAddSizedRaise: (event: CashEvent) => void;
  onLoadScenario: (inputs: ModelInputs) => void;
  onSaveSnapshot: (name: string, inputs: ModelInputs) => void;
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
  survivalProbabilityPct,
  savedScenarios,
  onCopyShareLink,
  shareCopied,
  onUpdateStress,
  onAddSizedRaise,
  onLoadScenario,
  onSaveSnapshot,
}) => {
  const cases = useMemo(() => buildBoardComparison(inputs), [inputs]);
  const { downside, base, upside } = cases;

  const waterfallSteps = useMemo(
    () => buildCashWaterfall(inputs.startingCash, summary.months),
    [inputs.startingCash, summary.months]
  );

  // Raise sizing & equity dilution planner local controls
  const suggestedDefaultMonth = summary.zeroCashMonthIndex
    ? Math.max(2, Math.min(inputs.horizonMonths, summary.zeroCashMonthIndex - 4))
    : 12;
  const [raiseMonth, setRaiseMonth] = useState<number>(suggestedDefaultMonth);
  const [targetRunway, setTargetRunway] = useState<number>(28);
  const [minCashBuffer, setMinCashBuffer] = useState<number>(300000);
  const [preMoneyVal, setPreMoneyVal] = useState<number>(14000000);
  const [raiseAddedBanner, setRaiseAddedBanner] = useState<boolean>(false);
  const [customExitM, setCustomExitM] = useState<number>(150);
  const [showUpdateMemo, setShowUpdateMemo] = useState<boolean>(false);
  const [memoCopied, setMemoCopied] = useState<boolean>(false);
  const [showSlideDeck, setShowSlideDeck] = useState<boolean>(false);

  const exitWaterfall = useMemo(
    () => buildExitWaterfall(summary, customExitM > 0 ? customExitM * 1000000 : undefined),
    [summary, customExitM]
  );

  const investorUpdateMd = useMemo(
    () => generateInvestorUpdateMarkdown(inputs, summary, survivalProbabilityPct),
    [inputs, summary, survivalProbabilityPct]
  );

  const handleCopyMemo = async () => {
    try {
      await navigator.clipboard.writeText(investorUpdateMd);
    } catch {
      // Ignore clipboard fallback
    }
    setMemoCopied(true);
    window.setTimeout(() => setMemoCopied(false), 2200);
  };

  const handleDownloadMemo = () => {
    const blob = new Blob([investorUpdateMd], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeName = inputs.scenarioName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    a.download = `${safeName || 'investor-update'}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadDataRoomBundle = () => {
    const bundle = {
      manifest: 'Runway Ledger Data Room Bundle v1',
      scenarioName: inputs.scenarioName,
      exportedAt: new Date().toISOString(),
      summary: {
        runwayMonths: summary.runwayMonths,
        endingArr: summary.endingArrAtHorizon,
        endingCash: summary.endingCashAtHorizon,
        founderOwnership: summary.endingFounderOwnershipPct,
      },
      inputs,
      investorMemo: investorUpdateMd,
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `data-room-bundle-${inputs.scenarioName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const raiseSizing = useMemo(
    () =>
      calculateRaiseSizing(
        inputs,
        Math.min(inputs.horizonMonths, Math.max(1, raiseMonth)),
        targetRunway,
        minCashBuffer,
        preMoneyVal
      ),
    [inputs, raiseMonth, targetRunway, minCashBuffer, preMoneyVal]
  );

  const startLabel = formatMonthYear(inputs.startYear, inputs.startMonth, 0).full;
  const endLabel =
    summary.months[summary.months.length - 1]?.dateLabel ||
    formatMonthYear(inputs.startYear, inputs.startMonth, inputs.horizonMonths - 1).full;

  const activeEvents = inputs.cashEvents
    .filter((e) => e.enabled)
    .sort((a, b) => a.month - b.month);
  const activeHires = inputs.hires.filter((h) => h.enabled && h.count > 0);
  const totalHeadcountPlanned = activeHires.reduce((sum, h) => sum + h.count, 0);

  const horizonMonth = summary.months[summary.months.length - 1] || summary.months[0];
  const totalBadDebtHorizon = summary.months.reduce((acc, m) => acc + (m.badDebtExpense || 0), 0);
  const horizonNetWorkingCapital =
    horizonMonth.endingCash +
    (horizonMonth.accountsReceivable || 0) -
    (horizonMonth.accountsPayable || 0);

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

  const stress = inputs.boardStress || DEFAULT_BOARD_STRESS;

  const handleInsertSizedRaise = () => {
    if (raiseSizing.recommendedRaiseAmount <= 0) return;
    onAddSizedRaise({
      id: `evt-sized-${Date.now()}`,
      label: `Planned Raise (${formatCurrency(raiseSizing.recommendedRaiseAmount, true)})`,
      type: 'raise',
      amount: raiseSizing.recommendedRaiseAmount,
      preMoneyValuation: preMoneyVal,
      month: Math.min(inputs.horizonMonths, Math.max(1, raiseMonth)),
      enabled: true,
    });
    setRaiseAddedBanner(true);
    window.setTimeout(() => setRaiseAddedBanner(false), 2400);
  };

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
              · Billing{' '}
              <span className="font-mono font-medium text-slate-800">
                {inputs.annualPrepaySharePct}% annual
              </span>{' '}
              · Founder Ownership{' '}
              <span className="font-mono font-medium text-slate-800">
                {summary.endingFounderOwnershipPct.toFixed(1)}%
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2" data-print-hide="true">
            <button
              type="button"
              onClick={() => setShowSlideDeck(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-teal-700 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-900 hover:bg-teal-100 whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              <Presentation className="h-3.5 w-3.5 text-teal-700" />
              <span>Present Board Deck</span>
            </button>
            <button
              type="button"
              onClick={() => setShowUpdateMemo((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                showUpdateMemo
                  ? 'border-teal-700 bg-teal-50 text-teal-900'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              <span>{showUpdateMemo ? 'Hide Investor Update' : 'Investor Update (MD)'}</span>
            </button>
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
              onClick={handleDownloadDataRoomBundle}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Data Room Bundle (.json)</span>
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

        <div className="mt-6">
          <ScenarioSandboxPanel
            currentInputs={inputs}
            savedScenarios={savedScenarios}
            onLoadScenario={onLoadScenario}
            onSaveSnapshot={onSaveSnapshot}
          />
        </div>

        {/* One-Click Markdown Investor Update Drawer */}
        {showUpdateMemo && (
          <div
            data-print-hide="true"
            className="mt-4 rounded-lg border border-slate-200 bg-slate-50/80 p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-slate-900">
                  Auto-Drafted Markdown Investor Update
                </div>
                <div className="text-[11px] text-slate-500">
                  Live metrics, cap table, and actuals variance formatted for Notion, Linear, or
                  investor emails.
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyMemo}
                  className="inline-flex items-center gap-1.5 rounded-md bg-teal-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-800 cursor-pointer"
                >
                  {memoCopied ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Copied Markdown</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy Markdown</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadMemo}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download .md</span>
                </button>
              </div>
            </div>
            <pre className="max-h-64 overflow-y-auto whitespace-pre-wrap rounded-md border border-slate-200 bg-white p-3 font-mono text-[11px] text-slate-800 leading-relaxed">
              {investorUpdateMd}
            </pre>
          </div>
        )}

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
            <div className="text-xs text-slate-500">Founder Ownership (M{inputs.horizonMonths})</div>
            <div className="mt-1 font-mono text-lg font-semibold text-teal-800 tabular-nums">
              {summary.endingFounderOwnershipPct.toFixed(1)}%
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500 font-mono tabular-nums">
              {summary.totalCapitalRaised > 0
                ? `${formatCurrency(summary.totalCapitalRaised, true)} raised · -${summary.totalDilutionPct.toFixed(1)}% dil`
                : `Started at ${inputs.startingFounderOwnershipPct}% · No new dilution`}
            </div>
          </div>
        </div>
      </section>

      {/* Base vs Upside vs Downside KPI Diff Table + Editable Stress Deltas */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Base vs. Upside vs. Downside KPI Comparison
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Customize bear and bull growth/churn stress deltas below to tune board scenario
                sensitivity.
              </p>
            </div>
            <button
              type="button"
              data-print-hide="true"
              onClick={() => onUpdateStress({ ...DEFAULT_BOARD_STRESS })}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset Stress Deltas</span>
            </button>
          </div>

          {/* Editable Stress Case Controls */}
          <div
            data-print-hide="true"
            className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-lg bg-slate-50 border border-slate-200/80 p-3 text-xs"
          >
            <label className="space-y-1">
              <span className="block text-[11px] font-medium text-amber-800">
                Downside Growth Δ (%)
              </span>
              <input
                type="number"
                step={0.5}
                max={0}
                value={stress.downsideGrowthDeltaPct}
                onChange={(e) =>
                  onUpdateStress({
                    ...stress,
                    downsideGrowthDeltaPct: Number(e.target.value) || 0,
                  })
                }
                className="w-full rounded border border-slate-200 bg-white px-2 py-1 text-right font-mono text-xs text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none"
              />
            </label>
            <label className="space-y-1">
              <span className="block text-[11px] font-medium text-amber-800">
                Downside Churn Δ (%)
              </span>
              <input
                type="number"
                step={0.2}
                min={0}
                value={stress.downsideChurnDeltaPct}
                onChange={(e) =>
                  onUpdateStress({
                    ...stress,
                    downsideChurnDeltaPct: Number(e.target.value) || 0,
                  })
                }
                className="w-full rounded border border-slate-200 bg-white px-2 py-1 text-right font-mono text-xs text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none"
              />
            </label>
            <label className="space-y-1">
              <span className="block text-[11px] font-medium text-green-800">
                Upside Growth Δ (%)
              </span>
              <input
                type="number"
                step={0.5}
                min={0}
                value={stress.upsideGrowthDeltaPct}
                onChange={(e) =>
                  onUpdateStress({
                    ...stress,
                    upsideGrowthDeltaPct: Number(e.target.value) || 0,
                  })
                }
                className="w-full rounded border border-slate-200 bg-white px-2 py-1 text-right font-mono text-xs text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none"
              />
            </label>
            <label className="space-y-1">
              <span className="block text-[11px] font-medium text-green-800">
                Upside Churn Δ (%)
              </span>
              <input
                type="number"
                step={0.2}
                max={0}
                value={stress.upsideChurnDeltaPct}
                onChange={(e) =>
                  onUpdateStress({
                    ...stress,
                    upsideChurnDeltaPct: Number(e.target.value) || 0,
                  })
                }
                className="w-full rounded border border-slate-200 bg-white px-2 py-1 text-right font-mono text-xs text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none"
              />
            </label>
          </div>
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
                  Ending Founder Ownership
                </td>
                <td className="py-2.5 px-4 text-slate-700">
                  {downside.summary.endingFounderOwnershipPct.toFixed(1)}%
                </td>
                <td className="py-2.5 px-4 bg-teal-50/30 font-semibold text-slate-900">
                  {base.summary.endingFounderOwnershipPct.toFixed(1)}%
                </td>
                <td className="py-2.5 px-4 text-slate-700">
                  {upside.summary.endingFounderOwnershipPct.toFixed(1)}%
                </td>
                <td className="py-2.5 pl-4 pr-6 text-slate-500">
                  -{base.summary.totalDilutionPct.toFixed(1)}% dil
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Cumulative Cash Waterfall Chart */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {inputs.horizonMonths}-Month Cumulative Cash Flow Waterfall
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Reconciles Starting Cash through cash collections, payroll, OpEx, capital raises,
              and ending cash balance.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-teal-700 inline-block" />
              Inflows / Collections
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-amber-600 inline-block" />
              Cash Outflows
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-slate-900 inline-block" />
              Start / End Balance
            </span>
          </div>
        </div>

        <CashWaterfallChart steps={waterfallSteps} />
      </section>

      {/* Fundraising Raise Sizing & Dilution Planner */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4 mb-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Fundraising Raise Sizer & Equity Dilution Planner
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Solves for the minimum round size needed to hit your target runway and minimum cash
              cushion at an assumed pre-money valuation.
            </p>
          </div>
          {!raiseSizing.isAlreadyFunded && (
            <button
              type="button"
              data-print-hide="true"
              onClick={handleInsertSizedRaise}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-teal-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {raiseAddedBanner ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Added to Model!</span>
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" />
                  <span>
                    Add {formatCurrency(raiseSizing.recommendedRaiseAmount, true)} Raise at M
                    {Math.min(inputs.horizonMonths, Math.max(1, raiseMonth))}
                  </span>
                </>
              )}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Raise Sizer Controls */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="block font-medium text-slate-700">Target Raise Month</span>
              <input
                type="number"
                min={1}
                max={inputs.horizonMonths}
                value={raiseMonth}
                onChange={(e) =>
                  setRaiseMonth(
                    Math.max(1, Math.min(inputs.horizonMonths, Number(e.target.value) || 1))
                  )
                }
                className="w-full rounded-md border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-right font-mono text-xs text-slate-900 tabular-nums focus:border-teal-700 focus:bg-white focus:outline-none"
              />
            </label>
            <label className="space-y-1">
              <span className="block font-medium text-slate-700">Target Runway (Mo)</span>
              <input
                type="number"
                min={12}
                max={60}
                step={3}
                value={targetRunway}
                onChange={(e) => setTargetRunway(Math.max(6, Number(e.target.value) || 24))}
                className="w-full rounded-md border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-right font-mono text-xs text-slate-900 tabular-nums focus:border-teal-700 focus:bg-white focus:outline-none"
              />
            </label>
            <label className="space-y-1">
              <span className="block font-medium text-slate-700">Min Cash Buffer ($)</span>
              <input
                type="number"
                min={0}
                step={50000}
                value={minCashBuffer}
                onChange={(e) => setMinCashBuffer(Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded-md border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-right font-mono text-xs text-slate-900 tabular-nums focus:border-teal-700 focus:bg-white focus:outline-none"
              />
            </label>
            <label className="space-y-1">
              <span className="block font-medium text-slate-700">Pre-Money Val ($)</span>
              <input
                type="number"
                min={500000}
                step={500000}
                value={preMoneyVal}
                onChange={(e) => setPreMoneyVal(Math.max(100000, Number(e.target.value) || 0))}
                className="w-full rounded-md border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-right font-mono text-xs text-slate-900 tabular-nums focus:border-teal-700 focus:bg-white focus:outline-none"
              />
            </label>
          </div>

          {/* Raise Sizer Computed Outcomes */}
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-3.5">
              <div className="text-[11px] text-slate-500">Recommended Raise</div>
              <div className="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums">
                {raiseSizing.isAlreadyFunded
                  ? '$0 (Funded)'
                  : formatCurrency(raiseSizing.recommendedRaiseAmount, true)}
              </div>
              <div className="mt-0.5 text-[10px] text-slate-500">
                {raiseSizing.isAlreadyFunded
                  ? 'Plan already meets goal'
                  : `At M${Math.min(inputs.horizonMonths, Math.max(1, raiseMonth))}`}
              </div>
            </div>

            <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-3.5">
              <div className="text-[11px] text-slate-500">Post-Money Valuation</div>
              <div className="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums">
                {formatCurrency(raiseSizing.postMoneyValuation, true)}
              </div>
              <div className="mt-0.5 text-[10px] text-slate-500">
                Pre {formatCurrency(preMoneyVal, true)}
              </div>
            </div>

            <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-3.5">
              <div className="text-[11px] text-slate-500">New Round Dilution</div>
              <div className="mt-1 font-mono text-base font-semibold text-amber-700 tabular-nums">
                {raiseSizing.dilutionPct.toFixed(1)}%
              </div>
              <div className="mt-0.5 text-[10px] text-slate-500">
                Post-raise: {raiseSizing.postRaiseFounderOwnershipPct.toFixed(1)}%
              </div>
            </div>

            <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-3.5">
              <div className="text-[11px] text-slate-500">Post-Raise Runway</div>
              <div className="mt-1 font-mono text-base font-semibold text-teal-800 tabular-nums">
                {formatRunwayLabel(raiseSizing.resultingRunwayMonths)}
              </div>
              <div className="mt-0.5 text-[10px] text-slate-500 font-mono">
                Min {formatCurrency(raiseSizing.resultingLowestCash, true)}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stakeholder Cap Table, ESOP Option Pool & Exit Payout Waterfall */}
      <section
        aria-label="Stakeholder Cap Table and Exit Waterfall"
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Stakeholder Cap Table, ESOP Pool & Exit Payout Waterfall (Month {inputs.horizonMonths})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Tracks Founders, ESOP option pool (including pre-round VC pool top-ups), Investors,
              senior debt payoff, and 1x non-participating preference vs. pro-rata conversion.
            </p>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-600" data-print-hide="true">
            <span>Custom Exit ($M)</span>
            <input
              type="number"
              min={1}
              max={5000}
              step={10}
              value={customExitM}
              onChange={(e) => setCustomExitM(Math.max(1, Number(e.target.value) || 100))}
              className="w-20 rounded-md border border-slate-200 bg-slate-50/70 px-2 py-1 text-right font-mono text-xs text-slate-900 tabular-nums focus:border-teal-700 focus:bg-white focus:outline-none"
            />
          </label>
        </div>

        {/* Stakeholder Split Bar & Summary */}
        <div className="space-y-3">
          <div className="flex h-4 w-full overflow-hidden rounded-md bg-slate-100">
            <div
              style={{ width: `${summary.endingFounderOwnershipPct}%` }}
              className="bg-teal-700 transition-all"
              title={`Founders: ${summary.endingFounderOwnershipPct.toFixed(1)}%`}
            />
            <div
              style={{ width: `${summary.endingEsopPoolPct}%` }}
              className="bg-sky-600 transition-all"
              title={`ESOP Pool: ${summary.endingEsopPoolPct.toFixed(1)}%`}
            />
            <div
              style={{ width: `${summary.endingInvestorOwnershipPct}%` }}
              className="bg-slate-400 transition-all"
              title={`Investors: ${summary.endingInvestorOwnershipPct.toFixed(1)}%`}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
            <div className="rounded-lg border border-slate-200/80 bg-slate-50/60 p-3">
              <div className="flex items-center gap-1.5 text-slate-500">
                <span className="h-2.5 w-2.5 rounded-xs bg-teal-700 inline-block" />
                <span>Founders</span>
              </div>
              <div className="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums">
                {summary.endingFounderOwnershipPct.toFixed(1)}%
              </div>
              <div className="text-[11px] text-slate-500 font-mono">
                Start {inputs.startingFounderOwnershipPct}%
              </div>
            </div>

            <div className="rounded-lg border border-slate-200/80 bg-slate-50/60 p-3">
              <div className="flex items-center gap-1.5 text-slate-500">
                <span className="h-2.5 w-2.5 rounded-xs bg-sky-600 inline-block" />
                <span>ESOP Option Pool</span>
              </div>
              <div className="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums">
                {summary.endingEsopPoolPct.toFixed(1)}%
              </div>
              <div className="text-[11px] text-slate-500 font-mono">
                Start {inputs.startingEsopPoolPct}%
              </div>
            </div>

            <div className="rounded-lg border border-slate-200/80 bg-slate-50/60 p-3">
              <div className="flex items-center gap-1.5 text-slate-500">
                <span className="h-2.5 w-2.5 rounded-xs bg-slate-400 inline-block" />
                <span>Investors (1x Pref)</span>
              </div>
              <div className="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums">
                {summary.endingInvestorOwnershipPct.toFixed(1)}%
              </div>
              <div className="text-[11px] text-slate-500 font-mono">
                Pref {formatCurrency(summary.totalInvestorPreferenceAmount, true)}
              </div>
            </div>

            <div className="rounded-lg border border-slate-200/80 bg-slate-50/60 p-3">
              <div className="text-slate-500">Senior Debt & SAFE Overhang</div>
              <div className="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums">
                {formatCurrency(summary.endingDebtAtHorizon, true)} debt
              </div>
              <div className="text-[11px] text-slate-500 font-mono">
                {summary.unconvertedSafeAtHorizon > 0
                  ? `${formatCurrency(summary.unconvertedSafeAtHorizon, true)} unconverted SAFE`
                  : 'All SAFEs converted or none'}
              </div>
            </div>
          </div>
        </div>

        {/* Exit Payout Waterfall Table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-right text-xs font-mono tabular-nums">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 font-sans text-[11px] font-semibold text-slate-500">
                <th className="py-2.5 pl-4 pr-3 text-left">Exit Valuation</th>
                <th className="py-2.5 px-3">Debt Payoff</th>
                <th className="py-2.5 px-3">Founders Payout</th>
                <th className="py-2.5 px-3">ESOP Pool</th>
                <th className="py-2.5 px-3">Investors Payout</th>
                <th className="py-2.5 pl-3 pr-4 text-left font-sans">Investor Mechanics</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {exitWaterfall.map((row) => (
                <tr
                  key={row.exitValuation}
                  className={
                    row.exitValuation === customExitM * 1000000 ? 'bg-teal-50/40 font-semibold' : ''
                  }
                >
                  <td className="py-2.5 pl-4 pr-3 text-left text-slate-900 font-semibold">
                    {formatCurrency(row.exitValuation, true)}
                  </td>
                  <td className="py-2.5 px-3 text-slate-600">
                    {row.debtPayoff > 0 ? `-${formatCurrency(row.debtPayoff, true)}` : '$0'}
                  </td>
                  <td className="py-2.5 px-3 text-teal-800 font-semibold">
                    {formatCurrency(row.foundersPayout, true)}{' '}
                    <span className="text-[11px] font-normal text-slate-500">
                      ({row.founderShareOfProceedsPct.toFixed(0)}%)
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-sky-700">
                    {formatCurrency(row.esopPayout, true)}
                  </td>
                  <td className="py-2.5 px-3 text-slate-800">
                    {formatCurrency(row.investorsPayout, true)}
                  </td>
                  <td className="py-2.5 pl-3 pr-4 text-left font-sans text-[11px] text-slate-500">
                    {row.investorPreferenceUsed
                      ? '1x Liquidation Preference'
                      : 'Converts to Common (Pro-Rata)'}
                  </td>
                </tr>
              ))}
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

      {/* Working Capital & Balance Sheet Health */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Working Capital & Collections Realism (Month {inputs.horizonMonths})
            </h3>
            <p className="text-xs text-slate-500">
              Invoiced customer collections ({inputs.dsoDays}d DSO), vendor terms ({inputs.dpoDays}d DPO), and unearned deferred revenue.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500 tabular-nums">
            {inputs.dsoDays}d DSO · {inputs.dpoDays}d DPO · {inputs.delinquencyRatePct}% Delinquency
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-3 space-y-0.5">
            <span className="text-[11px] text-slate-500">Ending Cash</span>
            <div className="font-mono text-sm font-bold text-slate-900 tabular-nums">
              {formatCurrency(horizonMonth.endingCash, true)}
            </div>
            <p className="text-[10px] text-slate-400">Bank liquid reserves</p>
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-3 space-y-0.5">
            <span className="text-[11px] text-slate-500">Accounts Receivable</span>
            <div className="font-mono text-sm font-bold text-sky-700 tabular-nums">
              {formatCurrency(horizonMonth.accountsReceivable || 0, true)}
            </div>
            <p className="text-[10px] text-slate-400">{inputs.dsoDays}d collection delay</p>
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-3 space-y-0.5">
            <span className="text-[11px] text-slate-500">Accounts Payable</span>
            <div className="font-mono text-sm font-bold text-amber-700 tabular-nums">
              {formatCurrency(horizonMonth.accountsPayable || 0, true)}
            </div>
            <p className="text-[10px] text-slate-400">{inputs.dpoDays}d vendor terms</p>
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-3 space-y-0.5">
            <span className="text-[11px] text-slate-500">Net Working Capital</span>
            <div
              className={`font-mono text-sm font-bold tabular-nums ${
                horizonNetWorkingCapital >= 0 ? 'text-teal-700' : 'text-red-600'
              }`}
            >
              {formatCurrency(horizonNetWorkingCapital, true)}
            </div>
            <p className="text-[10px] text-slate-400">Cash + AR - AP</p>
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-3 space-y-0.5">
            <span className="text-[11px] text-slate-500">Deferred Revenue</span>
            <div className="font-mono text-sm font-bold text-slate-900 tabular-nums">
              {formatCurrency(horizonMonth.deferredRevenue || 0, true)}
            </div>
            <p className="text-[10px] text-slate-400">12m upfront prepay</p>
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-3 space-y-0.5">
            <span className="text-[11px] text-slate-500">Bad Debt Loss</span>
            <div className="font-mono text-sm font-bold text-red-600 tabular-nums">
              -{formatCurrency(totalBadDebtHorizon, true)}
            </div>
            <p className="text-[10px] text-slate-400">Write-offs over horizon</p>
          </div>
        </div>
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
              {activeEvents.map((evt) => {
                const preMoney = evt.preMoneyValuation || 0;
                const safeCap = evt.valuationCap || 0;
                const dilPct =
                  evt.type === 'raise' && preMoney > 0
                    ? (evt.amount / (preMoney + evt.amount)) * 100
                    : evt.type === 'safe' && safeCap > 0
                    ? (evt.amount / (safeCap + evt.amount)) * 100
                    : 0;
                return (
                  <div key={evt.id} className="flex items-center justify-between py-2">
                    <div>
                      <div className="font-medium text-slate-800">{evt.label}</div>
                      <div className="text-[11px] text-slate-500">
                        Month {evt.month} ·{' '}
                        {evt.type === 'raise'
                          ? preMoney > 0
                            ? `Pre ${formatCurrency(preMoney, true)} (${dilPct.toFixed(1)}% dil)`
                            : 'Equity Raise'
                          : evt.type === 'safe'
                          ? `SAFE ${safeCap > 0 ? `${formatCurrency(safeCap, true)} cap` : 'uncapped'} · ${evt.safeDiscountPct ?? 20}% disc`
                          : evt.type === 'debt'
                          ? `Venture Debt · ${evt.interestRatePct ?? 11}% APR · ${evt.termMonths ?? 36}m (${evt.interestOnlyMonths ?? 6}m IO)`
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
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-slate-900">
            Hiring Schedule Summary ({totalHeadcountPlanned} Planned Headcount)
          </h3>
          <div className="mt-3 divide-y divide-slate-100 text-xs">
            {activeHires.slice(0, 8).map((h) => {
              const resolvedM = summary.resolvedHireStartMonths[h.id];
              return (
                <div key={h.id} className="flex items-center justify-between py-2">
                  <div>
                    <div className="font-medium text-slate-800">
                      {h.count}× {h.role}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {h.department} ·{' '}
                      {h.triggerType === 'mrr'
                        ? `At ${formatCurrency(h.mrrTriggerThreshold || 0, true)} MRR (${
                            resolvedM ? `hits M${resolvedM}` : 'unmet'
                          })`
                        : `Starts M${h.startMonth}`}
                      {inputs.gtmLinkEnabled && (h.monthlyNewMrrQuota || 0) > 0
                        ? ` · ${formatCurrency(h.monthlyNewMrrQuota || 0)}/mo quota`
                        : ''}
                    </div>
                  </div>
                  <div className="font-mono text-slate-700 tabular-nums">
                    {formatCurrency(h.annualSalary, true)}/yr
                  </div>
                </div>
              );
            })}
            {activeHires.length > 8 && (
              <div className="pt-2 text-[11px] text-slate-500">
                + {activeHires.length - 8} additional hiring lines
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Interactive Full-Screen Board Slide Deck */}
      <BoardSlideDeckModal
        isOpen={showSlideDeck}
        onClose={() => setShowSlideDeck(false)}
        inputs={inputs}
        summary={summary}
        survivalProbabilityPct={survivalProbabilityPct}
      />
    </div>
  );
};
