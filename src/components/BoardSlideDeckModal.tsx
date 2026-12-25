import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  FileJson,
  Printer,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  BoardDeckConfig,
  BoardDeckSlideConfig,
  BoardDeckSlideId,
  ModelInputs,
  ModelSummary,
} from '../types/model';
import {
  buildBoardComparison,
  buildCashWaterfall,
  buildCohortRetentionMatrix,
  buildExitWaterfall,
  buildPeriodPnlRollup,
} from '../lib/financialModel';
import { formatCurrency, formatPercent, formatSignedCurrency } from '../lib/formatters';
import {
  BoardCasesChart,
  CashRunwayChart,
  CashWaterfallChart,
  CohortRetentionCurveChart,
  WorkingCapitalChart,
} from './Charts';

interface BoardSlideDeckModalProps {
  isOpen: boolean;
  onClose: () => void;
  inputs: ModelInputs;
  summary: ModelSummary;
  survivalProbabilityPct?: number;
}

const DECK_STORAGE_KEY = 'runway_ledger_board_deck_v1';

const DEFAULT_SLIDES: BoardDeckSlideConfig[] = [
  { id: 'overview', title: 'Executive Runway & Solvency', enabled: true, note: '' },
  { id: 'unit-economics', title: 'Unit Economics & Efficiency', enabled: true, note: '' },
  { id: 'cohorts', title: 'Cohort Retention & Churn', enabled: true, note: '' },
  { id: 'cash-working-capital', title: 'Cash Waterfall & Balance Sheet', enabled: true, note: '' },
  { id: 'annual-pnl', title: 'Annual P&L Rollup', enabled: true, note: '' },
  { id: 'cap-table', title: 'Cap Table & Exit Waterfall', enabled: true, note: '' },
  { id: 'scenarios', title: 'Scenario Stress Matrix', enabled: true, note: '' },
];

const DEFAULT_DECK_CONFIG: BoardDeckConfig = {
  deckTitle: 'Runway Ledger · Board Briefing',
  deckSubtitle: 'Quarterly operating review, cash solvency, and scenario planning.',
  presenterNote: '',
  slides: DEFAULT_SLIDES,
};

function loadDeckConfig(): BoardDeckConfig {
  try {
    const raw = window.localStorage.getItem(DECK_STORAGE_KEY);
    if (!raw) return DEFAULT_DECK_CONFIG;
    const parsed = JSON.parse(raw) as Partial<BoardDeckConfig>;
    if (!parsed || typeof parsed !== 'object') return DEFAULT_DECK_CONFIG;

    const validIds = new Set<BoardDeckSlideId>(DEFAULT_SLIDES.map((s) => s.id));
    const seen = new Set<BoardDeckSlideId>();
    const mergedSlides: BoardDeckSlideConfig[] = [];

    if (Array.isArray(parsed.slides)) {
      for (const s of parsed.slides) {
        if (s && validIds.has(s.id) && !seen.has(s.id)) {
          seen.add(s.id);
          const fallback = DEFAULT_SLIDES.find((d) => d.id === s.id)!;
          mergedSlides.push({
            id: s.id,
            title: typeof s.title === 'string' && s.title.trim() ? s.title : fallback.title,
            enabled: typeof s.enabled === 'boolean' ? s.enabled : true,
            note: typeof s.note === 'string' ? s.note : '',
          });
        }
      }
    }
    for (const def of DEFAULT_SLIDES) {
      if (!seen.has(def.id)) {
        mergedSlides.push({ ...def });
      }
    }
    // Always ensure at least one slide stays enabled
    if (!mergedSlides.some((s) => s.enabled)) {
      mergedSlides[0].enabled = true;
    }

    return {
      deckTitle:
        typeof parsed.deckTitle === 'string' && parsed.deckTitle.trim()
          ? parsed.deckTitle
          : DEFAULT_DECK_CONFIG.deckTitle,
      deckSubtitle:
        typeof parsed.deckSubtitle === 'string'
          ? parsed.deckSubtitle
          : DEFAULT_DECK_CONFIG.deckSubtitle,
      presenterNote: typeof parsed.presenterNote === 'string' ? parsed.presenterNote : '',
      slides: mergedSlides,
    };
  } catch {
    return DEFAULT_DECK_CONFIG;
  }
}

const CHART_SLIDES = new Set<BoardDeckSlideId>([
  'overview',
  'cohorts',
  'cash-working-capital',
  'scenarios',
]);

async function exportSvgElementToPng(svgEl: SVGSVGElement, filename: string): Promise<void> {
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  if (!clone.getAttribute('xmlns')) {
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  }

  const viewBox = svgEl.getAttribute('viewBox');
  let width = svgEl.clientWidth || 840;
  let height = svgEl.clientHeight || 300;
  if (viewBox) {
    const parts = viewBox.split(/[\s,]+/).map(Number);
    if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
      width = parts[2];
      height = parts[3];
    }
  }

  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));

  // Inline computed font & fill styles for crisp SVG -> Canvas rendering
  const sourceEls = svgEl.querySelectorAll('text, path, line, rect, circle, polygon');
  const cloneEls = clone.querySelectorAll('text, path, line, rect, circle, polygon');
  sourceEls.forEach((src, i) => {
    const dst = cloneEls[i];
    if (!dst) return;
    const cs = window.getComputedStyle(src);
    if (src.tagName.toLowerCase() === 'text') {
      dst.setAttribute('fill', cs.fill || '#475569');
      dst.setAttribute('font-family', cs.fontFamily || 'system-ui, sans-serif');
      dst.setAttribute('font-size', cs.fontSize || '11px');
      dst.setAttribute('font-weight', cs.fontWeight || '400');
    }
  });

  const serializer = new XMLSerializer();
  const svgStr = serializer.serializeToString(clone);
  const encoded = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);

  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Failed to rasterize SVG chart'));
    img.src = encoded;
  });

  const scale = 2;
  const pad = 24;
  const canvas = document.createElement('canvas');
  canvas.width = (width + pad * 2) * scale;
  canvas.height = (height + pad * 2) * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.scale(scale, scale);
  ctx.drawImage(img, pad, pad, width, height);

  const dataUrl = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export const BoardSlideDeckModal: React.FC<BoardSlideDeckModalProps> = ({
  isOpen,
  onClose,
  inputs,
  summary,
  survivalProbabilityPct,
}) => {
  const [deckConfig, setDeckConfig] = useState<BoardDeckConfig>(() => loadDeckConfig());
  const [showBuilder, setShowBuilder] = useState(false);
  const [currentSlideIdx, setCurrentSlideIdx] = useState(0);
  const [wcChartTab, setWcChartTab] = useState<'waterfall' | 'balance-sheet'>('waterfall');
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const chartWrapRef = useRef<HTMLDivElement | null>(null);

  // Persist deck customizations in localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(DECK_STORAGE_KEY, JSON.stringify(deckConfig));
    } catch {
      // Ignore storage quota errors
    }
  }, [deckConfig]);

  const enabledSlides = useMemo(
    () => deckConfig.slides.filter((s) => s.enabled),
    [deckConfig.slides]
  );

  const safeIdx = Math.min(currentSlideIdx, Math.max(0, enabledSlides.length - 1));
  const activeSlide = enabledSlides[safeIdx] || deckConfig.slides[0];

  useEffect(() => {
    if (currentSlideIdx !== safeIdx) {
      setCurrentSlideIdx(safeIdx);
    }
  }, [currentSlideIdx, safeIdx]);

  // Keyboard navigation (skip when editing inputs/textareas inside Customize Deck drawer)
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        if (e.key === 'Escape') {
          target?.blur();
        }
        return;
      }

      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
        e.preventDefault();
        setCurrentSlideIdx((s) => Math.min(enabledSlides.length - 1, s + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        setCurrentSlideIdx((s) => Math.max(0, s - 1));
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, enabledSlides.length]);

  // Derived financial data
  const ue = summary.unitEconomics;
  const cases = useMemo(() => buildBoardComparison(inputs), [inputs]);
  const waterfallSteps = useMemo(
    () => buildCashWaterfall(inputs.startingCash, summary.months),
    [inputs.startingCash, summary.months]
  );
  const annualPnlRows = useMemo(
    () => buildPeriodPnlRollup(inputs, summary.months, 'annual'),
    [inputs, summary.months]
  );
  const cohortSummary = useMemo(
    () => buildCohortRetentionMatrix(inputs, summary.months),
    [inputs, summary.months]
  );
  const exitWaterfallRows = useMemo(() => buildExitWaterfall(summary), [summary]);
  const exitWaterfall = useMemo(() => {
    const row =
      exitWaterfallRows.find((r) => r.exitValuation === 100000000) ||
      exitWaterfallRows[Math.min(2, exitWaterfallRows.length - 1)] ||
      exitWaterfallRows[0];
    const investorMoic =
      summary.totalInvestorPreferenceAmount > 0 && row
        ? row.investorsPayout / summary.totalInvestorPreferenceAmount
        : null;
    return { row, investorMoic };
  }, [exitWaterfallRows, summary.totalInvestorPreferenceAmount]);

  const horizonMonth = summary.months[summary.months.length - 1] || summary.months[0];
  const horizonNetWorkingCapital =
    horizonMonth.endingCash +
    (horizonMonth.accountsReceivable || 0) -
    (horizonMonth.accountsPayable || 0);

  const flashStatus = (msg: string) => {
    setExportStatus(msg);
    window.setTimeout(() => setExportStatus(null), 2600);
  };

  const handleExportChartPng = async () => {
    const svgEl = chartWrapRef.current?.querySelector('svg');
    if (!svgEl) {
      flashStatus('No chart on this slide');
      return;
    }
    try {
      const slug = `${inputs.scenarioName}-${activeSlide.id}`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      await exportSvgElementToPng(svgEl, `runway-ledger-${slug}.png`);
      flashStatus('Exported chart PNG');
    } catch {
      flashStatus('PNG export failed');
    }
  };

  const handleExportDeckJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      scenarioName: inputs.scenarioName,
      horizonMonths: inputs.horizonMonths,
      deckConfig,
      kpis: {
        runwayMonths: summary.runwayMonths,
        zeroCashDateLabel: summary.zeroCashDateLabel,
        breakEvenDateLabel: summary.breakEvenDateLabel,
        survivalProbabilityPct: survivalProbabilityPct ?? null,
        endingCashAtHorizon: summary.endingCashAtHorizon,
        endingArrAtHorizon: summary.endingArrAtHorizon,
        endingHeadcountAtHorizon: summary.endingHeadcountAtHorizon,
        magicNumberYear1: ue.magicNumberYear1,
        arrPerEmployeeYear1: ue.arrPerEmployeeYear1,
        m12LogoRetentionPct: cohortSummary.m12LogoRetentionPct,
        m12NdrPct: cohortSummary.m12NdrPct,
      },
      annualPnl: annualPnlRows,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `runway-ledger-board-deck-${inputs.horizonMonths}m.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    flashStatus('Exported deck JSON');
  };

  const toggleSlideEnabled = (id: BoardDeckSlideId) => {
    setDeckConfig((prev) => {
      const target = prev.slides.find((s) => s.id === id);
      if (!target) return prev;
      const enabledCount = prev.slides.filter((s) => s.enabled).length;
      if (target.enabled && enabledCount <= 1) return prev;
      return {
        ...prev,
        slides: prev.slides.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)),
      };
    });
  };

  const moveSlide = (index: number, delta: -1 | 1) => {
    setDeckConfig((prev) => {
      const nextIdx = index + delta;
      if (nextIdx < 0 || nextIdx >= prev.slides.length) return prev;
      const nextSlides = [...prev.slides];
      const [moved] = nextSlides.splice(index, 1);
      nextSlides.splice(nextIdx, 0, moved);
      return { ...prev, slides: nextSlides };
    });
  };

  const updateSlideNote = (id: BoardDeckSlideId, note: string) => {
    setDeckConfig((prev) => ({
      ...prev,
      slides: prev.slides.map((s) => (s.id === id ? { ...s, note } : s)),
    }));
  };

  const resetDeck = () => {
    setDeckConfig(DEFAULT_DECK_CONFIG);
    setCurrentSlideIdx(0);
    flashStatus('Deck reset to defaults');
  };

  if (!isOpen) return null;

  const canExportChart = CHART_SLIDES.has(activeSlide.id);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Board Presentation Deck"
      className="fixed inset-0 z-50 flex flex-col bg-slate-950 text-white font-sans overflow-hidden"
    >
      {/* Header bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-3 shrink-0 bg-slate-900/90 backdrop-blur-md">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-6 w-1 bg-teal-500 rounded-full shrink-0" />
          <div className="min-w-0">
            <div className="text-[11px] uppercase tracking-wider text-teal-400 font-mono font-medium truncate">
              {deckConfig.deckTitle}
            </div>
            <div className="text-sm font-semibold text-slate-100 truncate">
              {inputs.scenarioName} · {inputs.horizonMonths} mo
            </div>
          </div>
        </div>

        {/* Slide navigation tabs */}
        <div className="flex items-center gap-1 bg-slate-950/70 p-1 rounded-lg border border-slate-800 overflow-x-auto max-w-full">
          {enabledSlides.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => setCurrentSlideIdx(idx)}
              className={`px-2.5 py-1 text-xs rounded-md font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                safeIdx === idx
                  ? 'bg-teal-700 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title={slide.title}
            >
              <span className="font-mono mr-1">{idx + 1}.</span>
              <span className="hidden xl:inline">{slide.title.split(' & ')[0]}</span>
            </button>
          ))}
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-2 shrink-0">
          {exportStatus && (
            <span className="text-[11px] font-mono text-teal-300 bg-teal-950/80 border border-teal-800 rounded px-2 py-1">
              {exportStatus}
            </span>
          )}
          {canExportChart && (
            <button
              type="button"
              onClick={handleExportChartPng}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Export Chart PNG</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowBuilder((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              showBuilder
                ? 'border-teal-500 bg-teal-900/50 text-teal-200'
                : 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Customize Deck</span>
          </button>
          <span className="text-xs font-mono text-slate-400 tabular-nums hidden md:inline px-1">
            {safeIdx + 1}/{enabledSlides.length}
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

      {/* Main Content + Optional Customize Builder Drawer */}
      <div className="flex-1 flex overflow-hidden">
        <main className="flex-1 overflow-y-auto px-6 md:px-10 py-6 flex flex-col justify-start">
          <div className="max-w-6xl mx-auto w-full my-auto space-y-5">
            {/* Slide 1: Executive Runway & Solvency */}
            {activeSlide.id === 'overview' && (
              <div className="space-y-5">
                <div className="space-y-1">
                  <span className="text-xs font-mono uppercase tracking-wider text-teal-400">
                    Slide {String(safeIdx + 1).padStart(2, '0')} · Capital & Runway
                  </span>
                  <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-white">
                    {activeSlide.title}
                  </h2>
                  <p className="text-sm text-slate-400">{deckConfig.deckSubtitle}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-1">
                    <div className="text-xs font-medium text-slate-400">Cash Runway</div>
                    <div className="text-2xl font-mono font-bold text-white tabular-nums">
                      {summary.runwayMonths !== null
                        ? `${summary.runwayMonths.toFixed(1)} mo`
                        : 'Default Alive'}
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
                        ? 'Sub-12 month reserve'
                        : 'Critical runway constraint'}
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-1">
                    <div className="text-xs font-medium text-slate-400">Zero-Cash Date</div>
                    <div className="text-2xl font-mono font-bold text-white tabular-nums">
                      {summary.zeroCashDateLabel || 'None'}
                    </div>
                    <div className="text-xs text-slate-400">
                      {summary.zeroCashMonthIndex
                        ? `Depletion at Month ${summary.zeroCashMonthIndex}`
                        : 'Solvent through horizon'}
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-1">
                    <div className="text-xs font-medium text-slate-400">Break-Even Horizon</div>
                    <div className="text-2xl font-mono font-bold text-teal-400 tabular-nums">
                      {summary.breakEvenDateLabel || 'Not in Horizon'}
                    </div>
                    <div className="text-xs text-slate-400">
                      {summary.breakEvenMonthIndex
                        ? `Profitable in M${summary.breakEvenMonthIndex}`
                        : 'Requires higher gross profit'}
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-1">
                    <div className="text-xs font-medium text-slate-400">Monte Carlo Survival</div>
                    <div className="text-2xl font-mono font-bold text-sky-400 tabular-nums">
                      {survivalProbabilityPct !== undefined
                        ? `${survivalProbabilityPct.toFixed(0)}%`
                        : '—'}
                    </div>
                    <div className="text-xs text-slate-400">240 growth/churn simulations</div>
                  </div>
                </div>

                {/* Live Embedded Cash Runway Chart */}
                <div
                  ref={chartWrapRef}
                  className="rounded-xl border border-slate-200 bg-white p-4 text-slate-900"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-1 border-b border-slate-100 text-xs">
                    <span className="font-semibold text-slate-800">
                      Cash Runway Trajectory ({inputs.horizonMonths}-Month Horizon)
                    </span>
                    <span className="font-mono text-slate-500 tabular-nums">
                      {formatCurrency(inputs.startingCash, true)} start →{' '}
                      {formatCurrency(summary.endingCashAtHorizon, true)} end
                    </span>
                  </div>
                  <CashRunwayChart
                    months={summary.months}
                    startingCash={inputs.startingCash}
                    zeroCashMonthIndex={summary.zeroCashMonthIndex}
                    breakEvenMonthIndex={summary.breakEvenMonthIndex}
                  />
                </div>
              </div>
            )}

            {/* Slide 2: Unit Economics & Sales Efficiency */}
            {activeSlide.id === 'unit-economics' && (
              <div className="space-y-5">
                <div className="space-y-1">
                  <span className="text-xs font-mono uppercase tracking-wider text-teal-400">
                    Slide {String(safeIdx + 1).padStart(2, '0')} · Unit Economics
                  </span>
                  <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-white">
                    {activeSlide.title}
                  </h2>
                  <p className="text-sm text-slate-400">
                    SaaS Magic Number, ARR per FTE, LTV:CAC, payback velocity, and Rule of 40.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-1">
                    <div className="text-xs font-medium text-slate-400">
                      SaaS Magic Number (Year 1)
                    </div>
                    <div className="text-3xl font-mono font-bold text-teal-400 tabular-nums">
                      {ue.magicNumberYear1 !== null ? `${ue.magicNumberYear1.toFixed(2)}x` : '—'}
                    </div>
                    <div className="text-xs text-slate-400">Net New ARR / Trailing S&M Spend</div>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-1">
                    <div className="text-xs font-medium text-slate-400">
                      ARR / Full-Time Employee
                    </div>
                    <div className="text-3xl font-mono font-bold text-white tabular-nums">
                      {formatCurrency(ue.arrPerEmployeeYear1, true)}
                    </div>
                    <div className="text-xs text-slate-400">
                      Productivity per active FTE at M12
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
                      {Number.isFinite(ue.cacPaybackMonths)
                        ? `${ue.cacPaybackMonths.toFixed(1)} mo`
                        : '—'}
                    </div>
                    <div className="text-xs text-slate-400">
                      {ue.cacPaybackMonths <= 12 ? 'Efficient (< 12 mo)' : 'Capital recovery window'}
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-1">
                    <div className="text-xs font-medium text-slate-400">Rule of 40 (Year 1)</div>
                    <div className="text-3xl font-mono font-bold text-teal-400 tabular-nums">
                      {formatPercent(ue.ruleOf40Year1Pct, 0)}
                    </div>
                    <div className="text-xs text-slate-400">
                      {ue.ruleOf40Year1Pct >= 40 ? 'Meets 40% benchmark' : 'Investing ahead of margin'}
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-1">
                    <div className="text-xs font-medium text-slate-400">
                      12-Month Net Dollar Retention
                    </div>
                    <div className="text-3xl font-mono font-bold text-white tabular-nums">
                      {formatPercent(ue.netDollarRetention12mPct, 0)}
                    </div>
                    <div className="text-xs text-slate-400">
                      +{inputs.expansionRatePct}% exp / -{inputs.monthlyChurnPct}% churn / mo
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Slide 3: Cohort Retention & Logo Churn Curves */}
            {activeSlide.id === 'cohorts' && (
              <div className="space-y-5">
                <div className="space-y-1">
                  <span className="text-xs font-mono uppercase tracking-wider text-teal-400">
                    Slide {String(safeIdx + 1).padStart(2, '0')} · Customer Durability
                  </span>
                  <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-white">
                    {activeSlide.title}
                  </h2>
                  <p className="text-sm text-slate-400">
                    12-month logo survival and NDR expansion curves compared against top-decile SaaS
                    retention benchmarks.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-1">
                    <div className="text-xs text-slate-400">M12 Logo Retention</div>
                    <div className="text-2xl font-mono font-bold text-sky-400 tabular-nums">
                      {cohortSummary.m12LogoRetentionPct.toFixed(1)}%
                    </div>
                    <div className="text-[11px] text-slate-500">Benchmark ~90.4%</div>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-1">
                    <div className="text-xs text-slate-400">M12 Cohort NDR</div>
                    <div className="text-2xl font-mono font-bold text-teal-400 tabular-nums">
                      {cohortSummary.m12NdrPct.toFixed(1)}%
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {cohortSummary.m12NdrPct >= 100 ? 'Net negative churn' : 'Net contraction'}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-1">
                    <div className="text-xs text-slate-400">Blended Monthly Churn</div>
                    <div className="text-2xl font-mono font-bold text-white tabular-nums">
                      {cohortSummary.avgMonthlyLogoChurnPct.toFixed(2)}%
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {inputs.segmentedRevenueEnabled ? 'Weighted tier mix' : 'Single-tier assumption'}
                    </div>
                  </div>
                </div>

                <div
                  ref={chartWrapRef}
                  className="rounded-xl border border-slate-200 bg-white p-4 text-slate-900 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-slate-100 text-xs">
                    <span className="font-semibold text-slate-800">
                      Cohort Retention Curves (M0–M11)
                    </span>
                    <div className="flex items-center gap-3 text-[11px] text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <span className="h-0.5 w-3 bg-teal-700 inline-block" /> NDR %
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="h-0.5 w-3 bg-sky-600 inline-block" /> Logo %
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="h-0 w-3 border-t-2 border-dashed border-slate-400 inline-block" />{' '}
                        Benchmark
                      </span>
                    </div>
                  </div>
                  <CohortRetentionCurveChart
                    curve={cohortSummary.curve}
                    segmentedEnabled={inputs.segmentedRevenueEnabled}
                  />
                </div>
              </div>
            )}

            {/* Slide 4: Cash Waterfall & Working Capital Balance Sheet */}
            {activeSlide.id === 'cash-working-capital' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div className="space-y-1">
                    <span className="text-xs font-mono uppercase tracking-wider text-teal-400">
                      Slide {String(safeIdx + 1).padStart(2, '0')} · Cash Flow & Balance Sheet
                    </span>
                    <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-white">
                      {activeSlide.title}
                    </h2>
                    <p className="text-sm text-slate-400">
                      DSO {inputs.dsoDays}d · DPO {inputs.dpoDays}d · Delinquency{' '}
                      {inputs.delinquencyRatePct}% · Net Working Capital{' '}
                      {formatCurrency(horizonNetWorkingCapital, true)} at M{inputs.horizonMonths}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 rounded-lg bg-slate-900 border border-slate-800 p-1">
                    <button
                      type="button"
                      onClick={() => setWcChartTab('waterfall')}
                      className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                        wcChartTab === 'waterfall'
                          ? 'bg-teal-700 text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Cash Waterfall
                    </button>
                    <button
                      type="button"
                      onClick={() => setWcChartTab('balance-sheet')}
                      className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                        wcChartTab === 'balance-sheet'
                          ? 'bg-teal-700 text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      AR / AP / Deferred Rev
                    </button>
                  </div>
                </div>

                <div
                  ref={chartWrapRef}
                  className="rounded-xl border border-slate-200 bg-white p-4 text-slate-900 space-y-2"
                >
                  {wcChartTab === 'waterfall' ? (
                    <>
                      <div className="text-xs font-semibold text-slate-800 pb-1 border-b border-slate-100">
                        Cumulative Cash Waterfall Bridge (Start → M{inputs.horizonMonths})
                      </div>
                      <CashWaterfallChart steps={waterfallSteps} />
                    </>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-slate-100 text-xs">
                        <span className="font-semibold text-slate-800">
                          Balance Sheet Working Capital Trajectory
                        </span>
                        <div className="flex items-center gap-3 text-[11px] text-slate-600">
                          <span className="inline-flex items-center gap-1">
                            <span className="h-0.5 w-3 bg-teal-700 inline-block" /> Cash
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <span className="h-0.5 w-3 bg-sky-600 inline-block" /> AR
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <span className="h-0 w-3 border-t-2 border-dashed border-indigo-600 inline-block" />{' '}
                            Deferred Rev
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <span className="h-0.5 w-3 bg-amber-600 inline-block" /> AP
                          </span>
                        </div>
                      </div>
                      <WorkingCapitalChart months={summary.months} />
                    </>
                  )}
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3.5">
                    <span className="text-slate-400">Ending Cash</span>
                    <div className="text-lg font-mono font-bold text-white tabular-nums mt-0.5">
                      {formatCurrency(horizonMonth.endingCash, true)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3.5">
                    <span className="text-slate-400">Receivables (AR)</span>
                    <div className="text-lg font-mono font-bold text-sky-400 tabular-nums mt-0.5">
                      {formatCurrency(horizonMonth.accountsReceivable || 0, true)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3.5">
                    <span className="text-slate-400">Payables (AP)</span>
                    <div className="text-lg font-mono font-bold text-amber-400 tabular-nums mt-0.5">
                      {formatCurrency(horizonMonth.accountsPayable || 0, true)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3.5">
                    <span className="text-slate-400">Deferred Revenue</span>
                    <div className="text-lg font-mono font-bold text-indigo-300 tabular-nums mt-0.5">
                      {formatCurrency(horizonMonth.deferredRevenue || 0, true)}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Slide 5: Annual P&L Rollup */}
            {activeSlide.id === 'annual-pnl' && (
              <div className="space-y-5">
                <div className="space-y-1">
                  <span className="text-xs font-mono uppercase tracking-wider text-teal-400">
                    Slide {String(safeIdx + 1).padStart(2, '0')} · Income Statement
                  </span>
                  <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-white">
                    {activeSlide.title}
                  </h2>
                  <p className="text-sm text-slate-400">
                    Multi-year fiscal P&L rollup summarizing revenue scale, margin progression, and
                    ending cash balance.
                  </p>
                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/60">
                  <table className="w-full border-collapse text-right text-xs font-mono tabular-nums">
                    <thead>
                      <tr className="border-b border-slate-800 bg-slate-900 font-sans text-[11px] font-semibold text-slate-400">
                        <th className="py-3 pl-5 pr-4 text-left">Metric</th>
                        {annualPnlRows.map((r) => (
                          <th key={r.key} className="py-3 px-4 whitespace-nowrap text-white">
                            {r.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      <tr>
                        <td className="py-2.5 pl-5 pr-4 text-left font-sans text-slate-300">
                          Net Revenue
                        </td>
                        {annualPnlRows.map((r) => (
                          <td key={`nr-${r.key}`} className="py-2.5 px-4 text-white">
                            {formatCurrency(r.netRevenue, true)}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-2.5 pl-5 pr-4 text-left font-sans text-slate-300">
                          Gross Profit (Margin)
                        </td>
                        {annualPnlRows.map((r) => (
                          <td key={`gp-${r.key}`} className="py-2.5 px-4 text-teal-300">
                            {formatCurrency(r.grossProfit, true)}{' '}
                            <span className="text-slate-500">({r.grossMarginPct.toFixed(0)}%)</span>
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-2.5 pl-5 pr-4 text-left font-sans text-slate-300">
                          Total OpEx
                        </td>
                        {annualPnlRows.map((r) => (
                          <td key={`ox-${r.key}`} className="py-2.5 px-4 text-slate-300">
                            -{formatCurrency(r.totalOpex, true)}
                          </td>
                        ))}
                      </tr>
                      <tr className="bg-slate-900/90 font-semibold">
                        <td className="py-2.5 pl-5 pr-4 text-left font-sans text-white">
                          EBITDA (Margin)
                        </td>
                        {annualPnlRows.map((r) => (
                          <td
                            key={`eb-${r.key}`}
                            className={`py-2.5 px-4 ${
                              r.ebitda >= 0 ? 'text-teal-400' : 'text-amber-400'
                            }`}
                          >
                            {formatSignedCurrency(r.ebitda, true)}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-2.5 pl-5 pr-4 text-left font-sans text-slate-300">
                          Ending Cash
                        </td>
                        {annualPnlRows.map((r) => (
                          <td
                            key={`ec-${r.key}`}
                            className={`py-2.5 px-4 ${
                              r.endingCash <= 0 ? 'text-red-400' : 'text-white'
                            }`}
                          >
                            {formatCurrency(r.endingCash, true)}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-2.5 pl-5 pr-4 text-left font-sans text-slate-300">
                          Ending ARR (YoY)
                        </td>
                        {annualPnlRows.map((r) => (
                          <td key={`ar-${r.key}`} className="py-2.5 px-4 text-sky-300">
                            {formatCurrency(r.endingArr, true)}
                            {r.yoyArrGrowthPct !== null && (
                              <span className="ml-1 text-[10px] text-slate-400">
                                ({r.yoyArrGrowthPct >= 0 ? '+' : ''}
                                {r.yoyArrGrowthPct.toFixed(0)}%)
                              </span>
                            )}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-2.5 pl-5 pr-4 text-left font-sans text-slate-300">
                          Headcount / ARR per FTE
                        </td>
                        {annualPnlRows.map((r) => (
                          <td key={`hc-${r.key}`} className="py-2.5 px-4 text-slate-300">
                            {r.endingHeadcount} · {formatCurrency(r.arrPerEmployee, true)}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-2.5 pl-5 pr-4 text-left font-sans text-slate-300">
                          Rule of 40
                        </td>
                        {annualPnlRows.map((r) => (
                          <td key={`r40-${r.key}`} className="py-2.5 px-4 text-white">
                            {r.ruleOf40Pct !== null ? `${r.ruleOf40Pct.toFixed(0)}%` : '—'}
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Slide 6: Cap Table & Exit Waterfall */}
            {activeSlide.id === 'cap-table' && (
              <div className="space-y-5">
                <div className="space-y-1">
                  <span className="text-xs font-mono uppercase tracking-wider text-teal-400">
                    Slide {String(safeIdx + 1).padStart(2, '0')} · Ownership & Returns
                  </span>
                  <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-white">
                    {activeSlide.title}
                  </h2>
                  <p className="text-sm text-slate-400">
                    Post-round equity distribution, ESOP option pool reserves, and proceeds at a
                    benchmark exit valuation.
                  </p>
                </div>

                {/* Visual Ownership Stacked Bar */}
                <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-3">
                  <div className="flex h-6 w-full overflow-hidden rounded-lg">
                    <div
                      style={{ width: `${Math.max(0, summary.endingFounderOwnershipPct)}%` }}
                      className="bg-teal-600 transition-all"
                      title={`Founders: ${summary.endingFounderOwnershipPct.toFixed(1)}%`}
                    />
                    <div
                      style={{ width: `${Math.max(0, summary.endingEsopPoolPct)}%` }}
                      className="bg-sky-500 transition-all"
                      title={`ESOP: ${summary.endingEsopPoolPct.toFixed(1)}%`}
                    />
                    <div
                      style={{ width: `${Math.max(0, summary.endingInvestorOwnershipPct)}%` }}
                      className="bg-slate-400 transition-all"
                      title={`Investors: ${summary.endingInvestorOwnershipPct.toFixed(1)}%`}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <span className="h-2.5 w-2.5 rounded-xs bg-teal-600" />
                        <span>Founders Ownership</span>
                      </div>
                      <div className="text-2xl font-mono font-bold text-teal-400 tabular-nums mt-1">
                        {summary.endingFounderOwnershipPct.toFixed(1)}%
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <span className="h-2.5 w-2.5 rounded-xs bg-sky-500" />
                        <span>ESOP Option Pool</span>
                      </div>
                      <div className="text-2xl font-mono font-bold text-sky-400 tabular-nums mt-1">
                        {summary.endingEsopPoolPct.toFixed(1)}%
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <span className="h-2.5 w-2.5 rounded-xs bg-slate-400" />
                        <span>Investors Ownership</span>
                      </div>
                      <div className="text-2xl font-mono font-bold text-white tabular-nums mt-1">
                        {summary.endingInvestorOwnershipPct.toFixed(1)}%
                      </div>
                    </div>
                  </div>
                </div>

                {exitWaterfall.row && (
                  <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-5 space-y-3">
                    <h3 className="text-sm font-semibold text-slate-200">
                      Exit Payout Waterfall ($
                      {(exitWaterfall.row.exitValuation / 1000000).toFixed(0)}M Benchmark)
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                      <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3.5 space-y-1">
                        <span className="text-slate-400">Founders Proceeds</span>
                        <div className="text-xl font-mono font-bold text-teal-400 tabular-nums">
                          {formatCurrency(exitWaterfall.row.foundersPayout, true)}
                        </div>
                        <p className="text-[11px] text-slate-500">
                          {exitWaterfall.row.founderShareOfProceedsPct.toFixed(1)}% of proceeds
                        </p>
                      </div>
                      <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3.5 space-y-1">
                        <span className="text-slate-400">ESOP Pool Proceeds</span>
                        <div className="text-xl font-mono font-bold text-sky-400 tabular-nums">
                          {formatCurrency(exitWaterfall.row.esopPayout, true)}
                        </div>
                        <p className="text-[11px] text-slate-500">Employee grant reserve</p>
                      </div>
                      <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3.5 space-y-1">
                        <span className="text-slate-400">Investors Proceeds</span>
                        <div className="text-xl font-mono font-bold text-white tabular-nums">
                          {formatCurrency(exitWaterfall.row.investorsPayout, true)}
                        </div>
                        <p className="text-[11px] text-slate-500">
                          {exitWaterfall.investorMoic !== null
                            ? `${exitWaterfall.investorMoic.toFixed(1)}x MOIC`
                            : 'Pro-rata common'}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Slide 7: Scenario Stress Matrix */}
            {activeSlide.id === 'scenarios' && (
              <div className="space-y-5">
                <div className="space-y-1">
                  <span className="text-xs font-mono uppercase tracking-wider text-teal-400">
                    Slide {String(safeIdx + 1).padStart(2, '0')} · Sensitivity Analysis
                  </span>
                  <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-white">
                    {activeSlide.title}
                  </h2>
                  <p className="text-sm text-slate-400">
                    Comparing Base Plan against downside contraction and upside outperformance.
                  </p>
                </div>

                <div
                  ref={chartWrapRef}
                  className="rounded-xl border border-slate-200 bg-white p-4 text-slate-900"
                >
                  <div className="text-xs font-semibold text-slate-800 pb-1 border-b border-slate-100">
                    Cash Balance: Downside vs. Base vs. Upside ({inputs.horizonMonths} months)
                  </div>
                  <BoardCasesChart
                    downsideMonths={cases.downside.summary.months}
                    baseMonths={cases.base.summary.months}
                    upsideMonths={cases.upside.summary.months}
                    startingCash={inputs.startingCash}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {(
                    [
                      {
                        label: 'Downside Stress',
                        data: cases.downside,
                        border: 'border-amber-900/60 bg-amber-950/20',
                        title: 'text-amber-400',
                      },
                      {
                        label: 'Base Plan (Target)',
                        data: cases.base,
                        border: 'border-teal-700 bg-teal-950/30',
                        title: 'text-teal-400',
                      },
                      {
                        label: 'Upside Outperformance',
                        data: cases.upside,
                        border: 'border-sky-900/60 bg-sky-950/20',
                        title: 'text-sky-400',
                      },
                    ] as const
                  ).map((c) => (
                    <div
                      key={c.label}
                      className={`rounded-xl border ${c.border} p-4 space-y-2.5 text-xs`}
                    >
                      <div className={`font-semibold uppercase tracking-wider ${c.title}`}>
                        {c.label}
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Runway</span>
                        <span className="font-mono font-semibold text-white">
                          {c.data.summary.runwayMonths !== null
                            ? `${c.data.summary.runwayMonths.toFixed(1)} mo`
                            : 'Alive'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">M{inputs.horizonMonths} Cash</span>
                        <span className="font-mono text-white">
                          {formatCurrency(c.data.summary.endingCashAtHorizon, true)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">M{inputs.horizonMonths} ARR</span>
                        <span className="font-mono text-white">
                          {formatCurrency(c.data.summary.endingArrAtHorizon, true)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Custom Executive Slide Commentary Note (if entered) */}
            {(activeSlide.note.trim() || deckConfig.presenterNote.trim()) && (
              <div className="rounded-lg border border-slate-800 bg-slate-900/60 px-4 py-3 text-xs text-slate-300 space-y-1">
                {activeSlide.note.trim() && (
                  <p>
                    <span className="font-semibold text-teal-400 mr-1.5">Slide Note:</span>
                    {activeSlide.note}
                  </p>
                )}
                {deckConfig.presenterNote.trim() && safeIdx === 0 && (
                  <p className="text-slate-400">
                    <span className="font-semibold text-slate-300 mr-1.5">Presenter:</span>
                    {deckConfig.presenterNote}
                  </p>
                )}
              </div>
            )}
          </div>
        </main>

        {/* Right Side Customize Deck Builder Drawer */}
        {showBuilder && (
          <aside className="w-80 shrink-0 border-l border-slate-800 bg-slate-900 p-4 overflow-y-auto space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-semibold text-white">Customize Deck</h3>
                <p className="text-[11px] text-slate-400">Saved locally in your browser</p>
              </div>
              <button
                type="button"
                onClick={resetDeck}
                className="inline-flex items-center gap-1 rounded border border-slate-700 px-2 py-1 text-[11px] text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Deck Title</label>
                <input
                  type="text"
                  value={deckConfig.deckTitle}
                  onChange={(e) =>
                    setDeckConfig((prev) => ({ ...prev, deckTitle: e.target.value }))
                  }
                  className="w-full rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-teal-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Deck Subtitle</label>
                <input
                  type="text"
                  value={deckConfig.deckSubtitle}
                  onChange={(e) =>
                    setDeckConfig((prev) => ({ ...prev, deckSubtitle: e.target.value }))
                  }
                  className="w-full rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-teal-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Presenter / Cover Note</label>
                <textarea
                  rows={2}
                  placeholder="Optional note shown on slide 1..."
                  value={deckConfig.presenterNote}
                  onChange={(e) =>
                    setDeckConfig((prev) => ({ ...prev, presenterNote: e.target.value }))
                  }
                  className="w-full rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-teal-500 focus:outline-none resize-none"
                />
              </div>
            </div>

            <div className="space-y-2 border-t border-slate-800 pt-4">
              <div className="text-xs font-semibold text-slate-200">
                Slides Order & Visibility
              </div>
              <div className="space-y-1.5">
                {deckConfig.slides.map((slide, idx) => (
                  <div
                    key={slide.id}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-xs ${
                      slide.enabled
                        ? 'border-slate-700 bg-slate-950/80 text-white'
                        : 'border-slate-800 bg-slate-950/30 text-slate-500'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSlideEnabled(slide.id)}
                      className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                      aria-label={`${slide.enabled ? 'Hide' : 'Show'} ${slide.title}`}
                    >
                      {slide.enabled ? (
                        <Eye className="h-3.5 w-3.5 text-teal-400 shrink-0" />
                      ) : (
                        <EyeOff className="h-3.5 w-3.5 text-slate-600 shrink-0" />
                      )}
                      <span className="truncate">{slide.title}</span>
                    </button>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveSlide(idx, -1)}
                        aria-label={`Move ${slide.title} up`}
                        className="p-1 rounded hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === deckConfig.slides.length - 1}
                        onClick={() => moveSlide(idx, 1)}
                        aria-label={`Move ${slide.title} down`}
                        className="p-1 rounded hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2 border-t border-slate-800 pt-4 text-xs">
              <label className="block font-semibold text-slate-200">
                Commentary for Current Slide
              </label>
              <div className="text-[11px] text-slate-400">{activeSlide.title}</div>
              <textarea
                rows={3}
                placeholder="Add executive takeaway or board ask..."
                value={activeSlide.note}
                onChange={(e) => updateSlideNote(activeSlide.id, e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-teal-500 focus:outline-none resize-none"
              />
            </div>

            <div className="space-y-2 border-t border-slate-800 pt-4">
              <div className="text-xs font-semibold text-slate-200">Export Deck</div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleExportDeckJson}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 cursor-pointer"
                >
                  <FileJson className="h-3.5 w-3.5" />
                  <span>Deck JSON</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print PDF</span>
                </button>
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Footer controls bar */}
      <footer className="flex items-center justify-between border-t border-slate-800 px-6 py-3 shrink-0 bg-slate-900/90 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={safeIdx === 0}
            onClick={() => setCurrentSlideIdx((s) => Math.max(0, s - 1))}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Previous</span>
          </button>
          <span className="text-xs text-slate-400 hidden sm:inline">
            Use{' '}
            <kbd className="font-mono bg-slate-800 px-1.5 py-0.5 rounded text-[11px] border border-slate-700">
              ←
            </kbd>{' '}
            and{' '}
            <kbd className="font-mono bg-slate-800 px-1.5 py-0.5 rounded text-[11px] border border-slate-700">
              →
            </kbd>{' '}
            to navigate
          </span>
        </div>

        <div className="text-xs text-slate-400 font-medium truncate px-3">
          {activeSlide.title}
        </div>

        <button
          type="button"
          disabled={safeIdx >= enabledSlides.length - 1}
          onClick={() => setCurrentSlideIdx((s) => Math.min(enabledSlides.length - 1, s + 1))}
          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-teal-700 text-xs font-medium text-white hover:bg-teal-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <span>Next</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </footer>
    </div>
  );
};
