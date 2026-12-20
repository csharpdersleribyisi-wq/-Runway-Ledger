import { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  CheckCircle2,
  Download,
  Link2,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import {
  ModelInputs,
  MonthOverride,
  PlannedHire,
  SavedScenario,
} from './types/model';
import {
  SCENARIO_PRESETS,
  exportLedgerCsv,
  normalizeModelInputs,
  runFinancialModel,
} from './lib/financialModel';
import {
  buildShareUrl,
  clearScenarioParamFromUrl,
  readScenarioFromUrl,
} from './lib/urlShare';
import { formatCurrency } from './lib/formatters';
import {
  BurnAndRevenueChart,
  CashRunwayChart,
  MrrAndHeadcountChart,
} from './components/Charts';
import { ControlsSidebar } from './components/ControlsSidebar';
import { HiringPlan } from './components/HiringPlan';
import { UnitEconomicsPanel } from './components/UnitEconomicsPanel';
import { MonthlyLedger } from './components/MonthlyLedger';
import { BoardView } from './components/BoardView';

type WorkspaceTab = 'projections' | 'hiring' | 'unit-economics' | 'ledger' | 'board';

const STORAGE_CURRENT_KEY = 'runway_ledger_current_v1';
const STORAGE_SAVED_KEY = 'runway_ledger_saved_v1';

function loadInitialBootState(): { inputs: ModelInputs; fromShareLink: boolean } {
  const shared = readScenarioFromUrl();
  if (shared) {
    return { inputs: shared, fromShareLink: true };
  }
  try {
    const raw = localStorage.getItem(STORAGE_CURRENT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ModelInputs>;
      if (parsed && typeof parsed.startingCash === 'number' && Array.isArray(parsed.hires)) {
        return { inputs: normalizeModelInputs(parsed), fromShareLink: false };
      }
    }
  } catch {
    // Fall back to default preset
  }
  return { inputs: structuredClone(SCENARIO_PRESETS[0].inputs), fromShareLink: false };
}

function loadSavedScenarios(): SavedScenario[] {
  try {
    const raw = localStorage.getItem(STORAGE_SAVED_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SavedScenario[];
      if (Array.isArray(parsed)) {
        return parsed.map((s) => ({
          ...s,
          inputs: normalizeModelInputs(s.inputs),
        }));
      }
    }
  } catch {
    // Ignore storage error
  }
  return [];
}

export default function App() {
  const [bootState] = useState(() => loadInitialBootState());
  const [inputs, setInputs] = useState<ModelInputs>(bootState.inputs);
  const [loadedFromShareLink, setLoadedFromShareLink] = useState<boolean>(
    bootState.fromShareLink
  );
  const [savedScenarios, setSavedScenarios] = useState<SavedScenario[]>(() =>
    loadSavedScenarios()
  );
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('projections');
  const [burnChartMode, setBurnChartMode] = useState<'breakdown' | 'net-burn'>('breakdown');
  const [compareId, setCompareId] = useState<string>('none');
  const [showMobileControls, setShowMobileControls] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  // Inline scenario snapshot saver (no window.prompt)
  const [isSavingSnapshot, setIsSavingSnapshot] = useState(false);
  const [snapshotName, setSnapshotName] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CURRENT_KEY, JSON.stringify(inputs));
    } catch {
      // Ignore storage quota errors
    }
  }, [inputs]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SAVED_KEY, JSON.stringify(savedScenarios));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedScenarios]);

  const summary = useMemo(() => runFinancialModel(inputs), [inputs]);

  const comparison = useMemo(() => {
    if (compareId === 'none') return null;
    const preset = SCENARIO_PRESETS.find((p) => p.id === compareId);
    if (preset) {
      const sim = runFinancialModel({
        ...preset.inputs,
        horizonMonths: inputs.horizonMonths,
      });
      return { name: preset.name, months: sim.months };
    }
    const saved = savedScenarios.find((s) => s.id === compareId);
    if (saved) {
      const sim = runFinancialModel({
        ...saved.inputs,
        horizonMonths: inputs.horizonMonths,
      });
      return { name: saved.name, months: sim.months };
    }
    return null;
  }, [compareId, inputs.horizonMonths, savedScenarios]);

  const patchInputs = (patch: Partial<ModelInputs>) => {
    setInputs((prev) => ({ ...prev, ...patch }));
  };

  const handleUpdateHires = (hires: PlannedHire[]) => {
    setInputs((prev) => ({ ...prev, hires }));
  };

  const handleUpdateOverride = (monthIndex: number, patch: MonthOverride | null) => {
    setInputs((prev) => {
      const nextOverrides = { ...prev.monthOverrides };
      if (patch === null) {
        delete nextOverrides[monthIndex];
      } else {
        nextOverrides[monthIndex] = patch;
      }
      return { ...prev, monthOverrides: nextOverrides };
    });
  };

  const handleClearAllOverrides = () => {
    setInputs((prev) => ({ ...prev, monthOverrides: {} }));
  };

  const handleApplyPreset = (presetId: string) => {
    const preset = SCENARIO_PRESETS.find((p) => p.id === presetId);
    if (preset) {
      setInputs(structuredClone(preset.inputs));
      return;
    }
    const saved = savedScenarios.find((s) => s.id === presetId);
    if (saved) {
      setInputs(structuredClone(saved.inputs));
    }
  };

  const handleReset = () => {
    setInputs(structuredClone(SCENARIO_PRESETS[0].inputs));
    setCompareId('none');
  };

  const handleSaveSnapshot = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = snapshotName.trim() || `Scenario ${savedScenarios.length + 1}`;
    const entry: SavedScenario = {
      id: `saved-${Date.now()}`,
      name: cleanName,
      savedAt: new Date().toISOString(),
      inputs: structuredClone({ ...inputs, scenarioName: cleanName }),
    };
    setSavedScenarios((prev) => [entry, ...prev]);
    setInputs((prev) => ({ ...prev, scenarioName: cleanName }));
    setSnapshotName('');
    setIsSavingSnapshot(false);
  };

  const handleDeleteSaved = (id: string) => {
    setSavedScenarios((prev) => prev.filter((s) => s.id !== id));
    if (compareId === id) setCompareId('none');
  };

  const handleExportCsv = () => {
    const csv = exportLedgerCsv(inputs, summary);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeName = inputs.scenarioName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    a.download = `${safeName || 'runway-model'}-${inputs.horizonMonths}mo.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCopyShareLink = async () => {
    const url = buildShareUrl(inputs);
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Fallback: update browser URL bar cleanly if clipboard API is restricted
      try {
        window.history.replaceState({}, '', url);
      } catch {
        // Ignore history restrictions
      }
    }
    setShareCopied(true);
    window.setTimeout(() => setShareCopied(false), 2200);
  };

  const month1 = summary.months[0];
  const ue = summary.unitEconomics;

  const runwayDisplay =
    summary.runwayMonths === null
      ? 'Default Alive'
      : `${summary.runwayMonths.toFixed(1)} months`;

  const runwayAccent =
    summary.runwayStatus === 'default-alive'
      ? 'text-green-700'
      : summary.runwayStatus === 'critical'
      ? 'text-red-600'
      : summary.runwayStatus === 'warning'
      ? 'text-amber-700'
      : 'text-teal-700';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar: Strict 3-zone contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-6 py-3.5">
          {/* Zone 1: Single text element wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('projections');
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Runway Ledger
          </a>

          {/* Zone 2: 5 clean single-line nav links */}
          <nav
            aria-label="Primary workspace views"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {(
              [
                { id: 'projections', label: 'Projections' },
                { id: 'hiring', label: 'Hiring Plan' },
                { id: 'unit-economics', label: 'Unit Economics' },
                { id: 'ledger', label: 'Monthly Ledger' },
                { id: 'board', label: 'Board View' },
              ] as const
            ).map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-slate-950 font-semibold'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-[15px] h-0.5 bg-teal-700" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main id="top" className="mx-auto w-full max-w-[1440px] flex-1 px-4 sm:px-6 py-6 space-y-6">
        {loadedFromShareLink && (
          <div
            data-print-hide="true"
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-teal-200 bg-teal-50/70 px-4 py-2.5 text-xs text-teal-950"
          >
            <span>
              Loaded shared scenario{' '}
              <strong className="font-semibold">{inputs.scenarioName}</strong> from URL link. Save a
              snapshot to keep a named copy in your browser.
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  clearScenarioParamFromUrl();
                  setLoadedFromShareLink(false);
                }}
                className="inline-flex items-center gap-1 font-medium text-teal-800 hover:text-teal-950 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                <span>Dismiss</span>
              </button>
            </div>
          </div>
        )}

        {/* Workspace Toolbar: Scenarios, Horizon, Compare, Save */}
        <section
          aria-label="Scenario toolbar"
          data-print-hide="true"
          className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4"
        >
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label htmlFor="preset-select" className="text-xs font-medium text-slate-500">
                Scenario
              </label>
              <select
                id="preset-select"
                value={
                  SCENARIO_PRESETS.find((p) => p.name === inputs.scenarioName)?.id ||
                  savedScenarios.find((s) => s.name === inputs.scenarioName)?.id ||
                  'custom'
                }
                onChange={(e) => {
                  if (e.target.value !== 'custom') {
                    handleApplyPreset(e.target.value);
                  }
                }}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-900 focus:border-teal-700 focus:outline-none"
              >
                <option value="custom" disabled>
                  Custom ({inputs.scenarioName})
                </option>
                <optgroup label="Templates">
                  {SCENARIO_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </optgroup>
                {savedScenarios.length > 0 && (
                  <optgroup label="Saved Scenarios">
                    {savedScenarios.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </div>

            {/* Compare Overlay Select */}
            <div className="flex items-center gap-2">
              <label htmlFor="compare-select" className="text-xs font-medium text-slate-500">
                Compare vs.
              </label>
              <select
                id="compare-select"
                value={compareId}
                onChange={(e) => setCompareId(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-teal-700 focus:outline-none"
              >
                <option value="none">None</option>
                {SCENARIO_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
                {savedScenarios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Horizon Segmented Switch */}
            <div className="flex items-center rounded-lg bg-slate-200/70 p-0.5">
              {([24, 36] as const).map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => patchInputs({ horizonMonths: h })}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    inputs.horizonMonths === h
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {h} mo
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Mobile nav switcher */}
            <div className="flex md:hidden items-center gap-1 rounded-lg bg-slate-200/70 p-0.5">
              {(
                [
                  { id: 'projections', label: 'Charts' },
                  { id: 'hiring', label: 'Hiring' },
                  { id: 'unit-economics', label: 'Unit Econ' },
                  { id: 'ledger', label: 'Ledger' },
                  { id: 'board', label: 'Board' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 ${
                    activeTab === t.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowMobileControls((v) => !v)}
              className="lg:hidden inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>{showMobileControls ? 'Hide Inputs' : 'Model Inputs'}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyShareLink}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {shareCopied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-green-600" />
                  <span className="text-green-700">Copied!</span>
                </>
              ) : (
                <>
                  <Link2 className="h-3.5 w-3.5" />
                  <span>Share Link</span>
                </>
              )}
            </button>

            {isSavingSnapshot ? (
              <form onSubmit={handleSaveSnapshot} className="flex items-center gap-1.5">
                <input
                  type="text"
                  autoFocus
                  placeholder="Scenario name..."
                  value={snapshotName}
                  onChange={(e) => setSnapshotName(e.target.value)}
                  className="w-40 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-900 focus:border-teal-700 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-800 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setIsSavingSnapshot(false)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-600 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Cancel
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSnapshotName(`${inputs.scenarioName} Copy`);
                  setIsSavingSnapshot(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Bookmark className="h-3.5 w-3.5" />
                <span>Save Snapshot</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </section>

        {/* Saved Scenarios Quick Strip (only shown if user saved custom scenarios) */}
        {savedScenarios.length > 0 && (
          <div data-print-hide="true" className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
            <span className="font-medium text-slate-500">Saved snapshots:</span>
            {savedScenarios.map((s) => (
              <div key={s.id} className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleApplyPreset(s.id)}
                  className="font-medium text-teal-800 hover:underline cursor-pointer"
                >
                  {s.name}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteSaved(s.id)}
                  aria-label={`Delete ${s.name}`}
                  className="text-slate-400 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
                <span className="text-slate-300" aria-hidden="true">
                  ·
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Headline 4-Column KPI Strip */}
        <section
          aria-label="Key runway and unit economics summary"
          data-print-hide={activeTab === 'board' ? 'true' : undefined}
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
        >
          {/* KPI 1: Runway & Zero-Cash Date */}
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs font-medium text-slate-500">Cash Runway & Zero-Cash Date</div>
            <div className={`mt-1.5 flex items-center gap-2 font-mono text-2xl font-semibold tabular-nums ${runwayAccent}`}>
              {summary.runwayStatus === 'default-alive' && (
                <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0" />
              )}
              <span>{runwayDisplay}</span>
            </div>
            <div className="mt-2 text-xs text-slate-600 tabular-nums">
              {summary.zeroCashDateLabel ? (
                <>
                  Zero cash in{' '}
                  <span className="font-semibold text-red-700">
                    {summary.zeroCashDateLabel}
                  </span>{' '}
                  (M{summary.zeroCashMonthIndex})
                </>
              ) : (
                <>
                  Lowest cash{' '}
                  <span className="font-mono font-medium text-slate-900">
                    {formatCurrency(summary.lowestCash, true)}
                  </span>{' '}
                  in {summary.lowestCashMonthLabel}
                </>
              )}
            </div>
          </div>

          {/* KPI 2: Break-Even Month */}
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs font-medium text-slate-500">Operating Break-Even Month</div>
            <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {summary.breakEvenMonthIndex !== null
                ? `Month ${summary.breakEvenMonthIndex}`
                : 'Not reached'}
            </div>
            <div className="mt-2 text-xs text-slate-600 tabular-nums">
              {summary.breakEvenDateLabel ? (
                <>
                  Gross profit covers OpEx in{' '}
                  <span className="font-semibold text-green-700">
                    {summary.breakEvenDateLabel}
                  </span>
                </>
              ) : (
                'Increase MRR growth or trim burn to reach break-even'
              )}
            </div>
          </div>

          {/* KPI 3: Net Burn */}
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs font-medium text-slate-500">Month 1 Net Burn Rate</div>
            <div
              className={`mt-1.5 font-mono text-2xl font-semibold tabular-nums ${
                summary.month1NetBurn <= 0 ? 'text-green-700' : 'text-slate-900'
              }`}
            >
              {summary.month1NetBurn <= 0
                ? `+${formatCurrency(Math.abs(summary.month1NetBurn), true)}/mo`
                : `-${formatCurrency(summary.month1NetBurn, true)}/mo`}
            </div>
            <div className="mt-2 text-xs text-slate-600 tabular-nums">
              Peak burn{' '}
              <span className="font-mono font-medium text-slate-900">
                {summary.peakNetBurn <= 0
                  ? 'None'
                  : `-${formatCurrency(summary.peakNetBurn, true)}/mo`}
              </span>{' '}
              {summary.peakNetBurn > 0 ? `(${summary.peakBurnMonthLabel})` : ''}
            </div>
          </div>

          {/* KPI 4: Horizon ARR & LTV:CAC */}
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs font-medium text-slate-500">
              Month {inputs.horizonMonths} ARR & Unit Economics
            </div>
            <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {formatCurrency(summary.endingArrAtHorizon, true)}
            </div>
            <div className="mt-2 text-xs text-slate-600 font-mono tabular-nums">
              LTV:CAC{' '}
              <span
                className={`font-semibold ${
                  ue.ltvCacRatio >= 3 ? 'text-teal-700' : 'text-amber-700'
                }`}
              >
                {Number.isFinite(ue.ltvCacRatio) ? `${ue.ltvCacRatio.toFixed(1)}x` : '∞'}
              </span>{' '}
              · Payback{' '}
              <span className="font-medium text-slate-900">
                {Number.isFinite(ue.cacPaybackMonths)
                  ? `${ue.cacPaybackMonths.toFixed(1)}m`
                  : '—'}
              </span>
            </div>
          </div>
        </section>

        {/* Main Split Workspace: Sticky Controls Rail + Analytical Canvas */}
        <div className="flex flex-col lg:flex-row items-start gap-6">
          {/* Left Modeling Rail */}
          <div
            className={`w-full lg:w-[350px] xl:w-[370px] shrink-0 lg:sticky lg:top-20 ${
              showMobileControls ? 'block' : 'hidden lg:block'
            }`}
          >
            <ControlsSidebar
              inputs={inputs}
              onChange={patchInputs}
              activeHeadcountMonth1={month1.activeHeadcount}
              month1Payroll={month1.payrollCost}
              month1NetMrrGrowthPct={ue.netMonthlyGrowthPct}
            />
          </div>

          {/* Right Analytical Viewport */}
          <div className="w-full flex-1 min-w-0 space-y-6">
            {activeTab === 'projections' && (
              <>
                {/* Chart 1: Cash Balance & Runway Trajectory */}
                <section className="bg-white border border-slate-200 rounded-xl p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
                    <div>
                      <h1 className="text-lg font-semibold text-slate-900 text-balance">
                        Cash Balance & Zero-Cash Runway
                      </h1>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Starting cash {formatCurrency(inputs.startingCash)} ·{' '}
                        {summary.endingHeadcountAtHorizon} planned team members by Month{' '}
                        {inputs.horizonMonths}
                        {summary.actualsLastMonthIndex !== null
                          ? ` · Actuals logged through M${summary.actualsLastMonthIndex}`
                          : ''}
                        {comparison ? ` · Dashed line: ${comparison.name}` : ''}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                      {summary.actualsLastMonthIndex !== null && (
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-0.5 w-4 bg-slate-900 inline-block" />
                          Actuals
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-0.5 w-4 bg-teal-700 inline-block" />
                        Forecast Cash
                      </span>
                      {comparison && (
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-0.5 w-4 border-t-2 border-dashed border-slate-400 inline-block" />
                          {comparison.name}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-0.5 w-4 border-t border-dashed border-red-600 inline-block" />
                        $0 Zero Cash
                      </span>
                    </div>
                  </div>

                  <CashRunwayChart
                    months={summary.months}
                    startingCash={inputs.startingCash}
                    zeroCashMonthIndex={summary.zeroCashMonthIndex}
                    breakEvenMonthIndex={summary.breakEvenMonthIndex}
                    compareMonths={comparison?.months}
                    compareLabel={comparison?.name}
                  />
                </section>

                {/* Chart 2: Burn Rate vs Gross Profit */}
                <section className="bg-white border border-slate-200 rounded-xl p-6">
                  <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                    <div>
                      <h2 className="text-base font-semibold text-slate-900">
                        Monthly Burn Rate & Gross Profit Crossover
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {burnChartMode === 'breakdown'
                          ? 'Stacked operating costs (Payroll + OpEx/S&M) vs. SaaS gross profit'
                          : 'Monthly net cash burn (positive amber = cash burn, negative green = net profit)'}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                      <button
                        type="button"
                        onClick={() => setBurnChartMode('breakdown')}
                        className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          burnChartMode === 'breakdown'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Costs vs. Gross Profit
                      </button>
                      <button
                        type="button"
                        onClick={() => setBurnChartMode('net-burn')}
                        className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          burnChartMode === 'net-burn'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Net Burn Curve
                      </button>
                    </div>
                  </div>

                  <BurnAndRevenueChart months={summary.months} mode={burnChartMode} />

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
                    {burnChartMode === 'breakdown' ? (
                      <div className="flex flex-wrap items-center gap-5">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-xs bg-slate-700 inline-block" />
                          Loaded Payroll
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-xs bg-slate-300 inline-block" />
                          Fixed OpEx & Marketing
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-0.5 w-4 bg-teal-700 inline-block" />
                          Gross Profit ({inputs.grossMarginPct}% GM)
                        </span>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-5">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-xs bg-amber-600 inline-block" />
                          Monthly Net Burn
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-xs bg-green-600 inline-block" />
                          Net Cash Surplus (Profitable)
                        </span>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => setActiveTab('hiring')}
                      className="font-medium text-teal-700 hover:underline cursor-pointer"
                    >
                      Adjust {inputs.hires.filter((h) => h.enabled).length} hiring roles →
                    </button>
                  </div>
                </section>

                {/* Chart 3: MRR Growth & Headcount Ramp */}
                <section className="bg-white border border-slate-200 rounded-xl p-6">
                  <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                    <div>
                      <h2 className="text-base font-semibold text-slate-900">
                        MRR Trajectory & Headcount Scaling
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {formatCurrency(inputs.startingMrr)} starting MRR compounding at{' '}
                        {ue.netMonthlyGrowthPct.toFixed(1)}% net MoM ({inputs.mrrGrowthRatePct}%
                        new + {inputs.expansionRatePct}% exp - {inputs.monthlyChurnPct}% churn)
                      </p>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-0.5 w-4 bg-sky-600 inline-block" />
                        Ending MRR
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-0.5 w-4 border-t-2 border-dashed border-slate-600 inline-block" />
                        Team Headcount
                      </span>
                    </div>
                  </div>

                  <MrrAndHeadcountChart months={summary.months} />
                </section>

                {/* Inline Unit Economics & Sensitivity Preview */}
                <UnitEconomicsPanel
                  inputs={inputs}
                  summary={summary}
                  onApplyGrowthAndChurn={(mrrGrowthRatePct, monthlyChurnPct) =>
                    patchInputs({ mrrGrowthRatePct, monthlyChurnPct })
                  }
                />
              </>
            )}

            {activeTab === 'hiring' && (
              <HiringPlan
                hires={inputs.hires}
                horizonMonths={inputs.horizonMonths}
                startYear={inputs.startYear}
                startMonth={inputs.startMonth}
                payrollBurdenPct={inputs.payrollBurdenPct}
                gtmLinkEnabled={inputs.gtmLinkEnabled}
                gtmRampMonths={inputs.gtmRampMonths}
                onUpdateHires={handleUpdateHires}
              />
            )}

            {activeTab === 'unit-economics' && (
              <UnitEconomicsPanel
                inputs={inputs}
                summary={summary}
                onApplyGrowthAndChurn={(mrrGrowthRatePct, monthlyChurnPct) =>
                  patchInputs({ mrrGrowthRatePct, monthlyChurnPct })
                }
              />
            )}

            {activeTab === 'ledger' && (
              <MonthlyLedger
                months={summary.months}
                breakEvenMonthIndex={summary.breakEvenMonthIndex}
                zeroCashMonthIndex={summary.zeroCashMonthIndex}
                monthOverrides={inputs.monthOverrides}
                actualsLastMonthIndex={summary.actualsLastMonthIndex}
                cashVarianceVsPlan={summary.cashVarianceVsPlan}
                mrrVarianceVsPlan={summary.mrrVarianceVsPlan}
                onUpdateOverride={handleUpdateOverride}
                onClearAllOverrides={handleClearAllOverrides}
              />
            )}

            {activeTab === 'board' && (
              <BoardView
                inputs={inputs}
                summary={summary}
                onCopyShareLink={handleCopyShareLink}
                shareCopied={shareCopied}
              />
            )}
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-6 py-4 text-xs text-slate-500">
          <span>Runway Ledger · Client-side deterministic SaaS & cash flow model</span>
          <span>All assumptions and snapshots persist locally in your browser.</span>
        </div>
      </footer>
    </div>
  );
}
