import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  TrendingUp,
  X,
} from 'lucide-react';
import { ModelInputs, ModelSummary } from '../types/model';
import {
  buildBoardComparison,
  buildCashWaterfall,
  buildExitWaterfall,
} from '../lib/financialModel';
import { formatCurrency, formatPercent, formatSignedCurrency } from '../lib/formatters';

interface BoardSlideDeckModalProps {
  isOpen: boolean;
  onClose: () => void;
  inputs: ModelInputs;
  summary: ModelSummary;
  survivalProbabilityPct?: number;
}

const TOTAL_SLIDES = 5;

const SLIDE_TITLES = [
  'Executive Runway & Survival',
  'Unit Economics & Sales Efficiency',
  'Cash Waterfall & Working Capital',
  'Cap Table & Exit Waterfall',
  'Scenario Stress Matrix',
];

export const BoardSlideDeckModal: React.FC<BoardSlideDeckModalProps> = ({
  isOpen,
  onClose,
  inputs,
  summary,
  survivalProbabilityPct,
}) => {
  const [currentSlide, setCurrentSlide] = useState(0);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
        e.preventDefault();
        setCurrentSlide((s) => Math.min(TOTAL_SLIDES - 1, s + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        setCurrentSlide((s) => Math.max(0, s - 1));
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Derived financial data
  const ue = summary.unitEconomics;
  const cases = useMemo(() => buildBoardComparison(inputs), [inputs]);
  const waterfallSteps = useMemo(
    () => buildCashWaterfall(inputs.startingCash, summary.months),
    [inputs.startingCash, summary.months]
  );
  const exitWaterfall = useMemo(() => buildExitWaterfall(summary), [summary]);

  const horizonMonth = summary.months[summary.months.length - 1] || summary.months[0];
  const horizonNetWorkingCapital =
    horizonMonth.endingCash +
    (horizonMonth.accountsReceivable || 0) -
    (horizonMonth.accountsPayable || 0);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Board Presentation Deck"
      className="fixed inset-0 z-50 flex flex-col bg-slate-950 text-white font-sans overflow-hidden select-none"
    >
      {/* Header bar */}
      <header className="flex items-center justify-between border-b border-slate-800 px-6 py-4 shrink-0 bg-slate-900/80 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="h-6 w-1 bg-teal-500 rounded-full" />
          <div>
            <div className="text-xs uppercase tracking-wider text-teal-400 font-mono font-medium">
              Runway Ledger · Board Briefing
            </div>
            <div className="text-sm font-semibold text-slate-100">{inputs.scenarioName}</div>
          </div>
        </div>

        {/* Slide navigation pills */}
        <div className="flex items-center gap-1.5 bg-slate-950/60 p-1 rounded-lg border border-slate-800">
          {SLIDE_TITLES.map((title, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setCurrentSlide(idx)}
              className={`px-3 py-1 text-xs rounded-md font-medium transition-colors cursor-pointer ${
                currentSlide === idx
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <span className="font-mono mr-1">{idx + 1}.</span>
              <span className="hidden md:inline">{title}</span>
            </button>
          ))}
        </div>

        {/* Right close and slide count */}
        <div className="flex items-center gap-4">
          <span className="text-xs font-mono text-slate-400 tabular-nums">
            Slide {currentSlide + 1} of {TOTAL_SLIDES}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Exit board deck"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Main Slide Content Canvas */}
      <main className="flex-1 overflow-y-auto px-8 py-8 flex flex-col justify-center max-w-6xl mx-auto w-full">
        {/* Slide 1: Executive Runway & Cash Briefing */}
        {currentSlide === 0 && (
          <div className="space-y-6">
            <div className="space-y-1">
              <span className="text-xs font-mono uppercase tracking-wider text-teal-400">
                Briefing 01 · Capital & Runway
              </span>
              <h2 className="text-3xl font-bold tracking-tight text-white">
                Executive Runway & Solvency Profile
              </h2>
              <p className="text-sm text-slate-400">
                Deterministic cash horizon, break-even milestone, and Monte Carlo survival risk over{' '}
                {inputs.horizonMonths} months.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-1">
                <div className="text-xs font-medium text-slate-400">Cash Runway</div>
                <div className="text-3xl font-mono font-bold text-white tabular-nums">
                  {summary.runwayMonths !== null ? `${summary.runwayMonths.toFixed(1)} mo` : 'Default Alive'}
                </div>
                <div
                  className={`text-xs font-medium ${
                    summary.runwayStatus === 'default-alive'
                      ? 'text-teal-400'
                      : summary.runwayStatus === 'warning'
                      ? 'text-amber-400'
                      : 'text-red-400'
                  }`}
                >
                  {summary.runwayStatus === 'default-alive'
                    ? 'Cash-flow positive in horizon'
                    : summary.runwayStatus === 'warning'
                    ? 'Sub-12 month runway reserve'
                    : 'Critical cash runway constraint'}
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-1">
                <div className="text-xs font-medium text-slate-400">Zero-Cash Date</div>
                <div className="text-3xl font-mono font-bold text-white tabular-nums">
                  {summary.zeroCashDateLabel || 'None'}
                </div>
                <div className="text-xs text-slate-400">
                  {summary.zeroCashMonthIndex
                    ? `Depletion at Month ${summary.zeroCashMonthIndex}`
                    : 'Remains solvent through horizon'}
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-1">
                <div className="text-xs font-medium text-slate-400">Break-Even Horizon</div>
                <div className="text-3xl font-mono font-bold text-teal-400 tabular-nums">
                  {summary.breakEvenDateLabel || 'Not in Horizon'}
                </div>
                <div className="text-xs text-slate-400">
                  {summary.breakEvenMonthIndex
                    ? `Gross profit covers OpEx in M${summary.breakEvenMonthIndex}`
                    : 'Requires additional gross margin'}
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-1">
                <div className="text-xs font-medium text-slate-400">Monte Carlo Survival Odds</div>
                <div className="text-3xl font-mono font-bold text-sky-400 tabular-nums">
                  {survivalProbabilityPct !== undefined ? `${survivalProbabilityPct.toFixed(0)}%` : '—'}
                </div>
                <div className="text-xs text-slate-400">240 stochastic growth/churn iterations</div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-6 space-y-3">
              <h3 className="text-sm font-semibold text-slate-200">Executive Capital Commentary</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-slate-300">
                <div className="space-y-1">
                  <span className="text-slate-400 font-medium">Starting vs Ending Cash</span>
                  <div className="font-mono text-base font-semibold text-white">
                    {formatCurrency(inputs.startingCash, true)} →{' '}
                    {formatCurrency(summary.endingCashAtHorizon, true)}
                  </div>
                  <p className="text-slate-400">
                    Net cash delta of {formatSignedCurrency(summary.endingCashAtHorizon - inputs.startingCash, true)}
                  </p>
                </div>
                <div className="space-y-1">
                  <span className="text-slate-400 font-medium">Month 1 vs Peak Net Burn</span>
                  <div className="font-mono text-base font-semibold text-white">
                    -{formatCurrency(summary.month1NetBurn, true)}/mo → -{formatCurrency(summary.peakNetBurn, true)}/mo
                  </div>
                  <p className="text-slate-400">Peak burn occurs at {summary.peakBurnMonthLabel}</p>
                </div>
                <div className="space-y-1">
                  <span className="text-slate-400 font-medium">Headcount & Team Scaling</span>
                  <div className="font-mono text-base font-semibold text-white">
                    {summary.months[0].activeHeadcount} FTE → {summary.endingHeadcountAtHorizon} FTE
                  </div>
                  <p className="text-slate-400">
                    {inputs.hires.filter((h) => h.enabled).length} planned hiring roles across departments
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Slide 2: Unit Economics & Capital Efficiency */}
        {currentSlide === 1 && (
          <div className="space-y-6">
            <div className="space-y-1">
              <span className="text-xs font-mono uppercase tracking-wider text-teal-400">
                Briefing 02 · Unit Economics
              </span>
              <h2 className="text-3xl font-bold tracking-tight text-white">
                SaaS Unit Economics & Sales Efficiency
              </h2>
              <p className="text-sm text-slate-400">
                SaaS Magic Number, ARR per employee, LTV:CAC, payback velocity, and cohort retention.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-1">
                <div className="text-xs font-medium text-slate-400">SaaS Magic Number (Year 1)</div>
                <div className="text-3xl font-mono font-bold text-teal-400 tabular-nums">
                  {ue.magicNumberYear1 !== null ? `${ue.magicNumberYear1.toFixed(2)}x` : '—'}
                </div>
                <div className="text-xs text-slate-400">
                  {ue.magicNumberYear1 !== null && ue.magicNumberYear1 >= 1.0
                    ? 'Top quartile efficiency (>= 1.0x)'
                    : ue.magicNumberYear1 !== null && ue.magicNumberYear1 >= 0.75
                    ? 'Efficient growth (0.75x–1.0x)'
                    : 'Net New ARR / Trailing S&M Spend'}
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-1">
                <div className="text-xs font-medium text-slate-400">ARR / Full-Time Employee</div>
                <div className="text-3xl font-mono font-bold text-white tabular-nums">
                  {formatCurrency(ue.arrPerEmployeeYear1, true)}
                </div>
                <div className="text-xs text-slate-400">
                  Productivity per active headcount at M12
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-1">
                <div className="text-xs font-medium text-slate-400">LTV : CAC Ratio</div>
                <div className="text-3xl font-mono font-bold text-sky-400 tabular-nums">
                  {Number.isFinite(ue.ltvCacRatio) ? `${ue.ltvCacRatio.toFixed(1)}x` : '∞'}
                </div>
                <div className="text-xs text-slate-400">
                  LTV {formatCurrency(ue.ltv)} vs CAC {formatCurrency(ue.cac)}
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-1">
                <div className="text-xs font-medium text-slate-400">CAC Payback Period</div>
                <div className="text-3xl font-mono font-bold text-white tabular-nums">
                  {Number.isFinite(ue.cacPaybackMonths) ? `${ue.cacPaybackMonths.toFixed(1)} mo` : '—'}
                </div>
                <div className="text-xs text-slate-400">
                  {ue.cacPaybackMonths <= 12 ? 'Highly efficient (< 12 mo)' : 'Capital recovery window'}
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-1">
                <div className="text-xs font-medium text-slate-400">Rule of 40 (Year 1)</div>
                <div className="text-3xl font-mono font-bold text-teal-400 tabular-nums">
                  {formatPercent(ue.ruleOf40Year1Pct, 0)}
                </div>
                <div className="text-xs text-slate-400">
                  {ue.ruleOf40Year1Pct >= 40 ? 'Meets 40% benchmark' : 'Investing ahead of margins'}
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-1">
                <div className="text-xs font-medium text-slate-400">12-Month Net Dollar Retention</div>
                <div className="text-3xl font-mono font-bold text-white tabular-nums">
                  {formatPercent(ue.netDollarRetention12mPct, 0)}
                </div>
                <div className="text-xs text-slate-400">
                  +{inputs.expansionRatePct}% exp / -{inputs.monthlyChurnPct}% churn / mo
                </div>
              </div>
            </div>

            {inputs.segmentedRevenueEnabled && (
              <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-5 flex flex-wrap items-center justify-between gap-4 text-xs">
                <div>
                  <span className="font-semibold text-slate-200">Segment Mix Strategy:</span>{' '}
                  <span className="text-slate-400">
                    {100 - inputs.enterpriseSharePct}% Self-Serve ({formatCurrency(inputs.arpu)} ARPU) ·{' '}
                    {inputs.enterpriseSharePct}% Enterprise ({formatCurrency(inputs.enterpriseArpu)} ARPU with{' '}
                    {inputs.enterpriseSalesCycleMonths}m sales lag)
                  </span>
                </div>
                <div className="font-mono text-teal-400 font-medium">
                  Blended ARPU: {formatCurrency(summary.blendedArpu)} / acct
                </div>
              </div>
            )}
          </div>
        )}

        {/* Slide 3: Cash Flow Bridge & Working Capital Balance Sheet */}
        {currentSlide === 2 && (
          <div className="space-y-6">
            <div className="space-y-1">
              <span className="text-xs font-mono uppercase tracking-wider text-teal-400">
                Briefing 03 · Cash Flow & Balance Sheet
              </span>
              <h2 className="text-3xl font-bold tracking-tight text-white">
                Cash Waterfall Bridge & Working Capital
              </h2>
              <p className="text-sm text-slate-400">
                Bridge from starting cash to horizon balance, factoring in Accounts Receivable DSO lag and AP payment terms.
              </p>
            </div>

            {/* Waterfall summary cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2">
              {waterfallSteps.map((step, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-1"
                >
                  <div className="text-[11px] font-medium text-slate-400 truncate">{step.label}</div>
                  <div
                    className={`text-lg font-mono font-bold tabular-nums ${
                      step.type === 'start' || step.type === 'total'
                        ? 'text-white'
                        : step.delta >= 0
                        ? 'text-teal-400'
                        : 'text-amber-400'
                    }`}
                  >
                    {step.type === 'start' || step.type === 'total'
                      ? formatCurrency(step.runningCash, true)
                      : formatSignedCurrency(step.delta, true)}
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono">
                    Bal: {formatCurrency(step.runningCash, true)}
                  </div>
                </div>
              ))}
            </div>

            {/* Working Capital Balance Sheet Snapshot */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-6 space-y-4">
              <h3 className="text-sm font-semibold text-slate-200">
                Working Capital & Collections Realism at M{inputs.horizonMonths}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3.5 space-y-1">
                  <span className="text-slate-400">Ending Cash Balance</span>
                  <div className="text-xl font-mono font-bold text-white tabular-nums">
                    {formatCurrency(horizonMonth.endingCash, true)}
                  </div>
                  <p className="text-[11px] text-slate-500">Liquid bank reserves</p>
                </div>

                <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3.5 space-y-1">
                  <span className="text-slate-400">Accounts Receivable (AR)</span>
                  <div className="text-xl font-mono font-bold text-sky-400 tabular-nums">
                    {formatCurrency(horizonMonth.accountsReceivable || 0, true)}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Trapped cash: {inputs.dsoDays} days DSO collection delay
                  </p>
                </div>

                <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3.5 space-y-1">
                  <span className="text-slate-400">Accounts Payable (AP)</span>
                  <div className="text-xl font-mono font-bold text-amber-400 tabular-nums">
                    {formatCurrency(horizonMonth.accountsPayable || 0, true)}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Preserved cash: {inputs.dpoDays} days DPO payment terms
                  </p>
                </div>

                <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3.5 space-y-1">
                  <span className="text-slate-400">Net Working Capital</span>
                  <div
                    className={`text-xl font-mono font-bold tabular-nums ${
                      horizonNetWorkingCapital >= 0 ? 'text-teal-400' : 'text-red-400'
                    }`}
                  >
                    {formatCurrency(horizonNetWorkingCapital, true)}
                  </div>
                  <p className="text-[11px] text-slate-500">Cash + AR - AP</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Slide 4: Cap Table & Exit Waterfall */}
        {currentSlide === 3 && (
          <div className="space-y-6">
            <div className="space-y-1">
              <span className="text-xs font-mono uppercase tracking-wider text-teal-400">
                Briefing 04 · Ownership & Returns
              </span>
              <h2 className="text-3xl font-bold tracking-tight text-white">
                Cap Table Ownership & Exit Waterfall
              </h2>
              <p className="text-sm text-slate-400">
                Post-round equity distribution, ESOP option pool reserves, and proceeds at varying exit valuations.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-1">
                <div className="text-xs font-medium text-slate-400">Founders Ownership</div>
                <div className="text-3xl font-mono font-bold text-teal-400 tabular-nums">
                  {summary.endingFounderOwnershipPct.toFixed(1)}%
                </div>
                <div className="text-xs text-slate-400">
                  {summary.totalDilutionPct > 0
                    ? `-${summary.totalDilutionPct.toFixed(1)}% diluted by financing rounds`
                    : '100% initial equity retained'}
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-1">
                <div className="text-xs font-medium text-slate-400">ESOP Option Pool</div>
                <div className="text-3xl font-mono font-bold text-sky-400 tabular-nums">
                  {summary.endingEsopPoolPct.toFixed(1)}%
                </div>
                <div className="text-xs text-slate-400">Reserved for executive & engineering grants</div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-1">
                <div className="text-xs font-medium text-slate-400">Investors Ownership</div>
                <div className="text-3xl font-mono font-bold text-white tabular-nums">
                  {summary.endingInvestorOwnershipPct.toFixed(1)}%
                </div>
                <div className="text-xs text-slate-400">
                  Pref buffer: {formatCurrency(summary.totalInvestorPreferenceAmount, true)}
                </div>
              </div>
            </div>

            {/* Exit Waterfall comparison */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-5 space-y-3">
              <h3 className="text-sm font-semibold text-slate-200">
                Exit Payout Waterfall (${(exitWaterfall.exitValuation / 1000000).toFixed(0)}M Exit Benchmark)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3.5 space-y-1">
                  <span className="text-slate-400">Founders Proceeds</span>
                  <div className="text-xl font-mono font-bold text-teal-400 tabular-nums">
                    {formatCurrency(exitWaterfall.foundersPayout, true)}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {((exitWaterfall.foundersPayout / exitWaterfall.exitValuation) * 100).toFixed(1)}% of gross proceeds
                  </p>
                </div>

                <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3.5 space-y-1">
                  <span className="text-slate-400">ESOP Pool Proceeds</span>
                  <div className="text-xl font-mono font-bold text-sky-400 tabular-nums">
                    {formatCurrency(exitWaterfall.esopPayout, true)}
                  </div>
                  <p className="text-[11px] text-slate-500">Team wealth creation reserve</p>
                </div>

                <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3.5 space-y-1">
                  <span className="text-slate-400">Investors Proceeds & MOIC</span>
                  <div className="text-xl font-mono font-bold text-white tabular-nums">
                    {formatCurrency(exitWaterfall.investorsPayout, true)}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {exitWaterfall.investorMoic !== null ? `${exitWaterfall.investorMoic.toFixed(1)}x MOIC` : 'Common share'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Slide 5: Scenario Stress Matrix (Downside vs Base vs Upside) */}
        {currentSlide === 4 && (
          <div className="space-y-6">
            <div className="space-y-1">
              <span className="text-xs font-mono uppercase tracking-wider text-teal-400">
                Briefing 05 · Sensitivity Analysis
              </span>
              <h2 className="text-3xl font-bold tracking-tight text-white">
                Scenario Stress Matrix & Downside Buffer
              </h2>
              <p className="text-sm text-slate-400">
                Board-level comparison of the Base Plan against downside contraction and upside execution.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2">
              {/* Downside */}
              <div className="rounded-xl border border-amber-900/60 bg-amber-950/20 p-5 space-y-4">
                <div className="border-b border-amber-900/40 pb-3">
                  <div className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                    Downside Stress
                  </div>
                  <div className="text-sm text-slate-300 mt-0.5">
                    {cases.downside.growthRatePct.toFixed(1)}% growth · {cases.downside.churnPct.toFixed(1)}% churn
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Runway:</span>
                    <span className="font-mono font-semibold text-white">
                      {cases.downside.runwayMonths !== null ? `${cases.downside.runwayMonths.toFixed(1)} mo` : 'Alive'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Zero Cash Month:</span>
                    <span className="font-mono text-amber-300">
                      {cases.downside.zeroCashMonthIndex ? `M${cases.downside.zeroCashMonthIndex}` : 'None'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">M{inputs.horizonMonths} Ending Cash:</span>
                    <span className="font-mono font-semibold text-white">
                      {formatCurrency(cases.downside.endingCash, true)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">M{inputs.horizonMonths} ARR:</span>
                    <span className="font-mono text-white">
                      {formatCurrency(cases.downside.endingArr, true)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Base Plan */}
              <div className="rounded-xl border border-teal-700 bg-teal-950/30 p-5 space-y-4 ring-1 ring-teal-500/30">
                <div className="border-b border-teal-800/40 pb-3">
                  <div className="text-xs font-semibold uppercase tracking-wider text-teal-400">
                    Base Plan (Target)
                  </div>
                  <div className="text-sm text-slate-300 mt-0.5">
                    {cases.base.growthRatePct.toFixed(1)}% growth · {cases.base.churnPct.toFixed(1)}% churn
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Runway:</span>
                    <span className="font-mono font-semibold text-teal-300">
                      {cases.base.runwayMonths !== null ? `${cases.base.runwayMonths.toFixed(1)} mo` : 'Alive'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Zero Cash Month:</span>
                    <span className="font-mono text-slate-300">
                      {cases.base.zeroCashMonthIndex ? `M${cases.base.zeroCashMonthIndex}` : 'None'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">M{inputs.horizonMonths} Ending Cash:</span>
                    <span className="font-mono font-semibold text-white">
                      {formatCurrency(cases.base.endingCash, true)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">M{inputs.horizonMonths} ARR:</span>
                    <span className="font-mono font-semibold text-white">
                      {formatCurrency(cases.base.endingArr, true)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Upside */}
              <div className="rounded-xl border border-sky-900/60 bg-sky-950/20 p-5 space-y-4">
                <div className="border-b border-sky-900/40 pb-3">
                  <div className="text-xs font-semibold uppercase tracking-wider text-sky-400">
                    Upside Outperformance
                  </div>
                  <div className="text-sm text-slate-300 mt-0.5">
                    {cases.upside.growthRatePct.toFixed(1)}% growth · {cases.upside.churnPct.toFixed(1)}% churn
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Runway:</span>
                    <span className="font-mono font-semibold text-sky-300">
                      {cases.upside.runwayMonths !== null ? `${cases.upside.runwayMonths.toFixed(1)} mo` : 'Alive'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Zero Cash Month:</span>
                    <span className="font-mono text-slate-300">
                      {cases.upside.zeroCashMonthIndex ? `M${cases.upside.zeroCashMonthIndex}` : 'None'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">M{inputs.horizonMonths} Ending Cash:</span>
                    <span className="font-mono font-semibold text-white">
                      {formatCurrency(cases.upside.endingCash, true)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">M{inputs.horizonMonths} ARR:</span>
                    <span className="font-mono text-white">
                      {formatCurrency(cases.upside.endingArr, true)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer controls bar */}
      <footer className="flex items-center justify-between border-t border-slate-800 px-6 py-4 shrink-0 bg-slate-900/80 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={currentSlide === 0}
            onClick={() => setCurrentSlide((s) => Math.max(0, s - 1))}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Previous</span>
          </button>
          <span className="text-xs text-slate-400 hidden sm:inline">
            Use <kbd className="font-mono bg-slate-800 px-1.5 py-0.5 rounded text-[11px] border border-slate-700">←</kbd> and{' '}
            <kbd className="font-mono bg-slate-800 px-1.5 py-0.5 rounded text-[11px] border border-slate-700">→</kbd> to navigate
          </span>
        </div>

        <div className="text-xs text-slate-400 font-medium">
          {SLIDE_TITLES[currentSlide]}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={currentSlide === TOTAL_SLIDES - 1}
            onClick={() => setCurrentSlide((s) => Math.min(TOTAL_SLIDES - 1, s + 1))}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-teal-700 text-xs font-medium text-white hover:bg-teal-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <span>Next</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </footer>
    </div>
  );
};
