import React, { useMemo, useState } from 'react';
import { Check, FileSpreadsheet, RotateCcw, Upload } from 'lucide-react';
import {
  ModelInputs,
  ModelSummary,
  MonthOverride,
  MonthlyCloseState,
  MonthlyProjection,
} from '../types/model';
import { buildSampleActualsCsv, parseActualsCsv } from '../lib/actualsCsv';
import { formatCurrency, formatSignedCurrency } from '../lib/formatters';
import { BudgetVsActualsPanel } from './BudgetVsActualsPanel';
import { AccountingSyncModal } from './AccountingSyncModal';
import { AnnualPnlPanel } from './AnnualPnlPanel';

interface MonthlyLedgerProps {
  inputs: ModelInputs;
  summary: ModelSummary;
  months: MonthlyProjection[];
  startingMrr: number;
  monthlyChurnPct: number;
  expansionRatePct: number;
  breakEvenMonthIndex: number | null;
  zeroCashMonthIndex: number | null;
  monthOverrides: Record<number, MonthOverride>;
  monthlyCloseState: MonthlyCloseState;
  actualsLastMonthIndex: number | null;
  cashVarianceVsPlan: number | null;
  mrrVarianceVsPlan: number | null;
  onUpdateOverride: (monthIndex: number, patch: MonthOverride | null) => void;
  onImportOverrides: (
    overrides: Record<number, MonthOverride>,
    calibratedOrganicGrowthPct?: number
  ) => void;
  onClearAllOverrides: () => void;
  onUpdateCloseState: (next: MonthlyCloseState) => void;
  onApplyReforecast: (patch: Partial<ModelInputs>) => void;
}

type LedgerFilter = 'all' | 'actuals' | 'burning' | 'profitable';

export const MonthlyLedger: React.FC<MonthlyLedgerProps> = ({
  inputs,
  summary,
  months,
  startingMrr,
  monthlyChurnPct,
  expansionRatePct,
  breakEvenMonthIndex,
  zeroCashMonthIndex,
  monthOverrides,
  monthlyCloseState,
  actualsLastMonthIndex,
  cashVarianceVsPlan,
  mrrVarianceVsPlan,
  onUpdateOverride,
  onImportOverrides,
  onClearAllOverrides,
  onUpdateCloseState,
  onApplyReforecast,
}) => {
  const [filter, setFilter] = useState<LedgerFilter>('all');
  const [ledgerView, setLedgerView] = useState<'monthly' | 'quarterly' | 'annual'>('monthly');
  const [showImportDrawer, setShowImportDrawer] = useState(false);
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [showWorkingCapitalCols, setShowWorkingCapitalCols] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [calibrateForecast, setCalibrateForecast] = useState(false);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);

  const parsedCsv = useMemo(
    () => parseActualsCsv(csvText, months, startingMrr),
    [csvText, months, startingMrr]
  );

  // Convert implied net growth to implied organic growth given current churn & expansion
  const suggestedOrganicGrowthPct = useMemo(() => {
    if (parsedCsv.impliedMonthlyGrowthPct === null) return null;
    return Math.max(
      0,
      Number((parsedCsv.impliedMonthlyGrowthPct + monthlyChurnPct - expansionRatePct).toFixed(1))
    );
  }, [parsedCsv.impliedMonthlyGrowthPct, monthlyChurnPct, expansionRatePct]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCsvText(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleCommitImport = () => {
    if (parsedCsv.rows.length === 0) return;
    onImportOverrides(
      parsedCsv.suggestedOverrides,
      calibrateForecast && suggestedOrganicGrowthPct !== null
        ? suggestedOrganicGrowthPct
        : undefined
    );
    setImportFeedback(
      `Imported ${parsedCsv.rows.length} actual month${parsedCsv.rows.length === 1 ? '' : 's'}${
        calibrateForecast && suggestedOrganicGrowthPct !== null
          ? ` & calibrated organic growth to ${suggestedOrganicGrowthPct}%`
          : ''
      }`
    );
    setShowImportDrawer(false);
    window.setTimeout(() => setImportFeedback(null), 3500);
  };

  const filtered = useMemo(() => {
    if (filter === 'actuals') return months.filter((m) => m.isActual || m.hasOverride);
    if (filter === 'burning') return months.filter((m) => m.netBurn > 0);
    if (filter === 'profitable') return months.filter((m) => m.netBurn <= 0);
    return months;
  }, [months, filter]);

  const overrideCount = Object.keys(monthOverrides).length;

  const handleCellEdit = (
    monthIndex: number,
    field: 'endingMrr' | 'totalOpex' | 'endingCash',
    rawValue: string
  ) => {
    const trimmed = rawValue.trim();
    const existing = monthOverrides[monthIndex] || {};
    if (trimmed === '') {
      const next = { ...existing };
      delete next[field];
      if (
        !next.isActual &&
        next.endingMrr === undefined &&
        next.totalOpex === undefined &&
        next.endingCash === undefined &&
        !next.note
      ) {
        onUpdateOverride(monthIndex, null);
      } else {
        onUpdateOverride(monthIndex, next);
      }
      return;
    }
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) return;
    onUpdateOverride(monthIndex, {
      ...existing,
      isActual: existing.isActual ?? true,
      [field]: parsed,
    });
  };

  const handleNoteEdit = (monthIndex: number, rawNote: string) => {
    const existing = monthOverrides[monthIndex] || {};
    const trimmed = rawNote;
    if (!trimmed.trim()) {
      const next = { ...existing };
      delete next.note;
      if (
        !next.isActual &&
        next.endingMrr === undefined &&
        next.totalOpex === undefined &&
        next.endingCash === undefined
      ) {
        onUpdateOverride(monthIndex, null);
      } else {
        onUpdateOverride(monthIndex, next);
      }
      return;
    }
    onUpdateOverride(monthIndex, {
      ...existing,
      isActual: existing.isActual ?? true,
      note: trimmed,
    });
  };

  return (
    <div className="space-y-6">
      <BudgetVsActualsPanel
        inputs={inputs}
        summary={summary}
        monthlyCloseState={monthlyCloseState}
        onUpdateCloseState={onUpdateCloseState}
        onUpdateOverride={onUpdateOverride}
        onImportOverrides={onImportOverrides}
        onApplyReforecast={onApplyReforecast}
      />

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-base font-semibold text-slate-900">
              {ledgerView === 'monthly'
                ? 'Month-by-Month Financial Ledger & Actuals Overrides'
                : ledgerView === 'quarterly'
                ? 'Quarterly P&L Rollup Statement'
                : 'Annual Fiscal P&L Rollup Statement'}
            </h2>
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5">
              {(
                [
                  { id: 'monthly', label: 'Monthly Ledger' },
                  { id: 'quarterly', label: 'Quarterly P&L' },
                  { id: 'annual', label: 'Annual P&L' },
                ] as const
              ).map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setLedgerView(v.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    ledgerView === v.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>
          <p className="text-xs text-slate-500">
            {ledgerView === 'monthly'
              ? 'Edit cells directly or paste/upload CSV actuals to reconcile plan variance. Subsequent months chain automatically.'
              : `Aggregated income statement and SaaS efficiency rollup across ${months.length} months.`}
          </p>
        </div>

        {ledgerView === 'monthly' && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowImportDrawer((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showImportDrawer
                ? 'border-teal-700 bg-teal-50 text-teal-900'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>{showImportDrawer ? 'Close CSV Import' : 'Import Actuals (CSV / Paste)'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowSyncModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-teal-700 bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-900 hover:bg-teal-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>API Sync (QuickBooks/Xero)</span>
          </button>
          <button
            type="button"
            onClick={() => setShowWorkingCapitalCols((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
              showWorkingCapitalCols
                ? 'border-teal-700 bg-teal-50 text-teal-900 font-semibold'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <span>{showWorkingCapitalCols ? 'Hide AR/AP' : 'Show AR/AP'}</span>
          </button>
          {overrideCount > 0 && (
            <button
              type="button"
              onClick={onClearAllOverrides}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Clear {overrideCount} Actuals</span>
            </button>
          )}
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(
              [
                { id: 'all', label: `All (${months.length})` },
                {
                  id: 'actuals',
                  label: `Actuals (${months.filter((m) => m.isActual || m.hasOverride).length})`,
                },
                {
                  id: 'burning',
                  label: `Burning (${months.filter((m) => m.netBurn > 0).length})`,
                },
                {
                  id: 'profitable',
                  label: `Cash-Positive (${months.filter((m) => m.netBurn <= 0).length})`,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
        )}
      </div>

      {ledgerView !== 'monthly' ? (
        <div className="p-6">
          <AnnualPnlPanel
            inputs={inputs}
            months={months}
            granularity={ledgerView}
            onGranularityChange={(next) => setLedgerView(next)}
          />
        </div>
      ) : (
        <>
      {/* Import Confirmation Banner */}
      {importFeedback && (
        <div className="flex items-center gap-2 border-b border-green-200 bg-green-50/80 px-6 py-2 text-xs text-green-800">
          <Check className="h-3.5 w-3.5 shrink-0" />
          <span className="font-medium">{importFeedback}</span>
        </div>
      )}

      {/* CSV / Spreadsheet Actuals Import & Variance Reconciliation Panel */}
      {showImportDrawer && (
        <div className="border-b border-slate-200 bg-slate-50/80 px-6 py-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Paste or Upload Historical Actuals (CSV / TSV)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Accepts comma- or tab-separated rows with headers like{' '}
                <span className="font-mono text-slate-700">
                  Month, Ending MRR, Total OpEx, Ending Cash, Note
                </span>
                .
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setCsvText(buildSampleActualsCsv(months))}
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Load Sample 4-Month CSV
              </button>
              <label className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer">
                <Upload className="h-3.5 w-3.5" />
                <span>Upload .csv</span>
                <input
                  type="file"
                  accept=".csv,.tsv,.txt"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <textarea
            rows={5}
            aria-label="Paste CSV or TSV actuals data"
            placeholder={`Month,Ending MRR,Total OpEx,Ending Cash,Note\n${months[0]?.dateLabel || 'Jan 2027'},29500,64000,1745000,Strong Q1 close`}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white p-3 font-mono text-xs text-slate-800 focus:border-teal-700 focus:outline-none"
          />

          {parsedCsv.warnings.length > 0 && (
            <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 space-y-0.5">
              {parsedCsv.warnings.map((w, i) => (
                <div key={i}>{w}</div>
              ))}
            </div>
          )}

          {parsedCsv.rows.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="font-medium text-slate-700">
                  Variance Reconciliation Preview ({parsedCsv.rows.length} months matched)
                </div>
                <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums">
                  {parsedCsv.avgMrrVariance !== null && (
                    <span>
                      <span className="font-sans text-slate-500 mr-1">Avg MRR var:</span>
                      <span
                        className={`font-semibold ${
                          parsedCsv.avgMrrVariance >= 0 ? 'text-green-700' : 'text-red-600'
                        }`}
                      >
                        {formatSignedCurrency(parsedCsv.avgMrrVariance)}
                      </span>
                    </span>
                  )}
                  {parsedCsv.avgCashVariance !== null && (
                    <span>
                      <span className="font-sans text-slate-500 mr-1">Avg Cash var:</span>
                      <span
                        className={`font-semibold ${
                          parsedCsv.avgCashVariance >= 0 ? 'text-green-700' : 'text-red-600'
                        }`}
                      >
                        {formatSignedCurrency(parsedCsv.avgCashVariance)}
                      </span>
                    </span>
                  )}
                  {parsedCsv.impliedMonthlyGrowthPct !== null && (
                    <span className="text-teal-800">
                      <span className="font-sans text-slate-500 mr-1">Implied net MRR:</span>
                      {parsedCsv.impliedMonthlyGrowthPct >= 0 ? '+' : ''}
                      {parsedCsv.impliedMonthlyGrowthPct.toFixed(1)}%/mo
                    </span>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                <table className="w-full border-collapse text-right text-xs font-mono tabular-nums">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 font-sans text-[11px] font-semibold text-slate-500">
                      <th className="py-2 pl-3 pr-2 text-left">Month</th>
                      <th className="py-2 px-2">Actual MRR</th>
                      <th className="py-2 px-2">vs. Plan</th>
                      <th className="py-2 px-2">Actual OpEx</th>
                      <th className="py-2 px-2">vs. Plan</th>
                      <th className="py-2 px-2">Actual Cash</th>
                      <th className="py-2 pl-2 pr-3">vs. Plan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {parsedCsv.rows.map((r) => (
                      <tr key={r.monthIndex}>
                        <td className="py-1.5 pl-3 pr-2 text-left font-sans text-slate-800 whitespace-nowrap">
                          M{String(r.monthIndex).padStart(2, '0')} · {r.dateLabel}
                          {r.note ? (
                            <span className="ml-1.5 text-[10px] text-slate-400">({r.note})</span>
                          ) : null}
                        </td>
                        <td className="py-1.5 px-2 text-slate-900">
                          {r.endingMrr !== undefined ? formatCurrency(r.endingMrr) : '—'}
                        </td>
                        <td
                          className={`py-1.5 px-2 ${
                            r.mrrVariance === null
                              ? 'text-slate-400'
                              : r.mrrVariance >= 0
                              ? 'text-green-700'
                              : 'text-red-600'
                          }`}
                        >
                          {r.mrrVariance !== null ? formatSignedCurrency(r.mrrVariance) : '—'}
                        </td>
                        <td className="py-1.5 px-2 text-slate-900">
                          {r.totalOpex !== undefined ? formatCurrency(r.totalOpex) : '—'}
                        </td>
                        <td
                          className={`py-1.5 px-2 ${
                            r.opexVariance === null
                              ? 'text-slate-400'
                              : r.opexVariance <= 0
                              ? 'text-green-700'
                              : 'text-amber-700'
                          }`}
                        >
                          {r.opexVariance !== null ? formatSignedCurrency(r.opexVariance) : '—'}
                        </td>
                        <td className="py-1.5 px-2 text-slate-900">
                          {r.endingCash !== undefined ? formatCurrency(r.endingCash) : '—'}
                        </td>
                        <td
                          className={`py-1.5 pl-2 pr-3 ${
                            r.cashVariance === null
                              ? 'text-slate-400'
                              : r.cashVariance >= 0
                              ? 'text-green-700'
                              : 'text-red-600'
                          }`}
                        >
                          {r.cashVariance !== null ? formatSignedCurrency(r.cashVariance) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                {suggestedOrganicGrowthPct !== null ? (
                  <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={calibrateForecast}
                      onChange={(e) => setCalibrateForecast(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-slate-300 accent-teal-700 cursor-pointer"
                    />
                    <span>
                      Reconcile forward organic MRR growth to{' '}
                      <strong className="font-mono text-teal-800">
                        {suggestedOrganicGrowthPct.toFixed(1)}%/mo
                      </strong>{' '}
                      based on trailing actuals
                    </span>
                  </label>
                ) : (
                  <span className="text-xs text-slate-500">
                    Include 2+ months of MRR to calibrate trailing growth rate.
                  </span>
                )}

                <button
                  type="button"
                  onClick={handleCommitImport}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-1.5 text-xs font-medium text-white hover:bg-teal-800 cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Apply {parsedCsv.rows.length} Actual Months</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Actuals vs Formula Plan Variance Banner */}
      {actualsLastMonthIndex !== null && (
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-slate-50 px-6 py-2.5 text-xs">
          <div className="font-medium text-slate-700">
            Actuals & overrides active through{' '}
            <span className="font-mono font-semibold text-slate-900">
              Month {actualsLastMonthIndex}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-5 font-mono tabular-nums">
            {mrrVarianceVsPlan !== null && (
              <span>
                <span className="font-sans text-slate-500 mr-1.5">MRR vs. plan:</span>
                <span
                  className={`font-semibold ${
                    mrrVarianceVsPlan >= 0 ? 'text-green-700' : 'text-red-600'
                  }`}
                >
                  {formatSignedCurrency(mrrVarianceVsPlan)}
                </span>
              </span>
            )}
            {cashVarianceVsPlan !== null && (
              <span>
                <span className="font-sans text-slate-500 mr-1.5">Cash vs. plan:</span>
                <span
                  className={`font-semibold ${
                    cashVarianceVsPlan >= 0 ? 'text-green-700' : 'text-red-600'
                  }`}
                >
                  {formatSignedCurrency(cashVarianceVsPlan)}
                </span>
              </span>
            )}
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="p-10 text-center text-sm text-slate-500">
          No months match this filter in the current {months.length}-month horizon.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-right text-xs font-mono tabular-nums">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 font-sans text-[11px] font-semibold text-slate-500">
                <th className="py-2.5 pl-5 pr-2 text-left">Month</th>
                <th className="py-2.5 px-1.5 text-center">Mode</th>
                <th className="py-2.5 px-1.5 text-right">HC</th>
                <th className="py-2.5 px-2">New + Exp</th>
                <th className="py-2.5 px-2">Churn</th>
                <th className="py-2.5 px-2">Ending MRR (Edit)</th>
                <th className="py-2.5 px-2">Cash Collected</th>
                {showWorkingCapitalCols && (
                  <>
                    <th className="py-2.5 px-2 text-sky-800">AR ({inputs.dsoDays}d)</th>
                    <th className="py-2.5 px-2 text-amber-800">AP ({inputs.dpoDays}d)</th>
                  </>
                )}
                <th className="py-2.5 px-2">Total OpEx (Edit)</th>
                <th className="py-2.5 px-2">Net Cash Flow</th>
                <th className="py-2.5 px-2">Ending Cash (Edit)</th>
                <th className="py-2.5 pl-2 pr-5 text-left">Close Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((m) => {
                const isBreakEvenRow = breakEvenMonthIndex === m.monthIndex;
                const isZeroCashRow = zeroCashMonthIndex === m.monthIndex;
                const ov = monthOverrides[m.monthIndex];
                const isActualRow = Boolean(ov?.isActual);

                return (
                  <tr
                    key={m.monthIndex}
                    className={`transition-colors hover:bg-slate-50 ${
                      isZeroCashRow
                        ? 'bg-red-50/70'
                        : isBreakEvenRow
                        ? 'bg-green-50/70'
                        : isActualRow
                        ? 'bg-slate-50/90'
                        : ''
                    }`}
                  >
                    <td className="py-2 pl-5 pr-2 text-left font-sans whitespace-nowrap">
                      <span className="font-mono font-medium text-slate-500 mr-2">
                        M{String(m.monthIndex).padStart(2, '0')}
                      </span>
                      <span className="font-medium text-slate-900">{m.dateLabel}</span>
                      {isBreakEvenRow && (
                        <span className="ml-2 text-[11px] font-medium text-green-700">
                          · Break-even
                        </span>
                      )}
                      {isZeroCashRow && (
                        <span className="ml-2 text-[11px] font-medium text-red-700">
                          · Zero cash
                        </span>
                      )}
                      {m.capitalInjection !== 0 && (
                        <span
                          className={`ml-2 text-[11px] font-medium ${
                            m.capitalInjection > 0 ? 'text-sky-700' : 'text-amber-700'
                          }`}
                        >
                          · {formatSignedCurrency(m.capitalInjection, true)} event
                        </span>
                      )}
                      {m.debtService > 0 && (
                        <span className="ml-2 text-[11px] font-medium text-slate-500">
                          · -{formatCurrency(m.debtService, true)} debt
                        </span>
                      )}
                    </td>

                    <td className="py-2 px-1.5 text-center font-sans">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            if (isActualRow) {
                              onUpdateOverride(m.monthIndex, null);
                            } else {
                              onUpdateOverride(m.monthIndex, {
                                ...(ov || {}),
                                isActual: true,
                              });
                            }
                          }}
                          className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                            isActualRow
                              ? 'bg-slate-900 text-white'
                              : 'text-slate-500 hover:bg-slate-200/70 hover:text-slate-900'
                          }`}
                        >
                          {isActualRow ? 'Actual' : 'Est'}
                        </button>
                      </div>
                    </td>

                    <td className="py-2 px-1.5 text-slate-600">{m.activeHeadcount}</td>
                    <td className="py-2 px-2 text-teal-700">
                      +{formatCurrency(m.newMrr + m.expansionMrr)}
                    </td>
                    <td className="py-2 px-2 text-red-600">
                      -{formatCurrency(m.churnedMrr)}
                    </td>

                    {/* Inline Editable Ending MRR */}
                    <td className="py-1.5 px-1.5">
                      <input
                        type="number"
                        aria-label={`Ending MRR for Month ${m.monthIndex}`}
                        value={
                          ov && typeof ov.endingMrr === 'number'
                            ? ov.endingMrr
                            : Math.round(m.endingMrr)
                        }
                        onChange={(e) =>
                          handleCellEdit(m.monthIndex, 'endingMrr', e.target.value)
                        }
                        className={`w-24 rounded border px-1.5 py-1 text-right font-mono text-xs tabular-nums focus:border-teal-700 focus:bg-white focus:outline-none ${
                          ov && typeof ov.endingMrr === 'number'
                            ? 'border-teal-600 bg-teal-50/50 font-semibold text-teal-900'
                            : 'border-transparent bg-transparent text-slate-900 hover:border-slate-200'
                        }`}
                      />
                    </td>

                    <td className="py-2 px-2 text-slate-700" title={`Prepay timing delta: ${formatSignedCurrency(m.workingCapitalBoost)}`}>
                      <span>{formatCurrency(m.cashCollected)}</span>
                    </td>

                    {showWorkingCapitalCols && (
                      <>
                        <td className="py-2 px-2 text-sky-800 font-medium">
                          {formatCurrency(m.accountsReceivable || 0)}
                        </td>
                        <td className="py-2 px-2 text-amber-800 font-medium">
                          {formatCurrency(m.accountsPayable || 0)}
                        </td>
                      </>
                    )}

                    {/* Inline Editable Total OpEx */}
                    <td
                      className="py-1.5 px-1.5"
                      title={
                        m.salesCommissionCost > 0
                          ? `Includes ${formatCurrency(m.salesCommissionCost)} sales commissions`
                          : undefined
                      }
                    >
                      <input
                        type="number"
                        aria-label={`Total OpEx for Month ${m.monthIndex}`}
                        value={
                          ov && typeof ov.totalOpex === 'number'
                            ? ov.totalOpex
                            : Math.round(m.totalOpex)
                        }
                        onChange={(e) =>
                          handleCellEdit(m.monthIndex, 'totalOpex', e.target.value)
                        }
                        className={`w-24 rounded border px-1.5 py-1 text-right font-mono text-xs tabular-nums focus:border-teal-700 focus:bg-white focus:outline-none ${
                          ov && typeof ov.totalOpex === 'number'
                            ? 'border-teal-600 bg-teal-50/50 font-semibold text-teal-900'
                            : 'border-transparent bg-transparent text-slate-700 hover:border-slate-200'
                        }`}
                      />
                    </td>

                    <td
                      className={`py-2 px-2 font-medium ${
                        m.netCashFlow >= 0 ? 'text-green-700' : 'text-amber-700'
                      }`}
                    >
                      {formatSignedCurrency(m.netCashFlow)}
                    </td>

                    {/* Inline Editable Ending Cash */}
                    <td className="py-1.5 px-1.5">
                      <input
                        type="number"
                        aria-label={`Ending Cash for Month ${m.monthIndex}`}
                        value={
                          ov && typeof ov.endingCash === 'number'
                            ? ov.endingCash
                            : Math.round(m.endingCash)
                        }
                        onChange={(e) =>
                          handleCellEdit(m.monthIndex, 'endingCash', e.target.value)
                        }
                        className={`w-26 rounded border px-1.5 py-1 text-right font-mono text-xs font-semibold tabular-nums focus:border-teal-700 focus:bg-white focus:outline-none ${
                          ov && typeof ov.endingCash === 'number'
                            ? 'border-teal-600 bg-teal-50/50 text-teal-900'
                            : m.endingCash <= 0
                            ? 'border-transparent bg-transparent text-red-600 hover:border-red-200'
                            : 'border-transparent bg-transparent text-slate-900 hover:border-slate-200'
                        }`}
                      />
                    </td>

                    {/* Inline Editable Close / Variance Note */}
                    <td className="py-1.5 pl-1.5 pr-5 text-left font-sans">
                      <input
                        type="text"
                        aria-label={`Close note for Month ${m.monthIndex}`}
                        placeholder="Add note..."
                        value={ov?.note || ''}
                        onChange={(e) => handleNoteEdit(m.monthIndex, e.target.value)}
                        className="w-40 rounded border border-transparent bg-transparent px-2 py-1 text-xs text-slate-700 placeholder:text-slate-300 hover:border-slate-200 focus:border-teal-700 focus:bg-white focus:outline-none"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
        </>
      )}
      </div>
      <AccountingSyncModal
        isOpen={showSyncModal}
        onClose={() => setShowSyncModal(false)}
        months={months}
        startingMrr={startingMrr}
        onImportOverrides={(ov) => onImportOverrides(ov)}
      />
    </div>
  );
};
