import React, { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { MonthOverride, MonthlyProjection } from '../types/model';
import { formatCurrency, formatSignedCurrency } from '../lib/formatters';

interface MonthlyLedgerProps {
  months: MonthlyProjection[];
  breakEvenMonthIndex: number | null;
  zeroCashMonthIndex: number | null;
  monthOverrides: Record<number, MonthOverride>;
  actualsLastMonthIndex: number | null;
  cashVarianceVsPlan: number | null;
  mrrVarianceVsPlan: number | null;
  onUpdateOverride: (monthIndex: number, patch: MonthOverride | null) => void;
  onClearAllOverrides: () => void;
}

type LedgerFilter = 'all' | 'actuals' | 'burning' | 'profitable';

export const MonthlyLedger: React.FC<MonthlyLedgerProps> = ({
  months,
  breakEvenMonthIndex,
  zeroCashMonthIndex,
  monthOverrides,
  actualsLastMonthIndex,
  cashVarianceVsPlan,
  mrrVarianceVsPlan,
  onUpdateOverride,
  onClearAllOverrides,
}) => {
  const [filter, setFilter] = useState<LedgerFilter>('all');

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
      if (!next.isActual && next.endingMrr === undefined && next.totalOpex === undefined && next.endingCash === undefined) {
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

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Month-by-Month Financial Ledger & Actuals Overrides
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Edit any cell in Ending MRR, Total OpEx, or Ending Cash to record historical actuals or
            month-specific overrides. Subsequent months chain automatically.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
      </div>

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
                <th className="py-2.5 px-2">Total OpEx (Edit)</th>
                <th className="py-2.5 px-2">Net Cash Flow</th>
                <th className="py-2.5 pl-2 pr-5">Ending Cash (Edit)</th>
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

                    {/* Inline Editable Total OpEx */}
                    <td className="py-1.5 px-1.5">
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
                    <td className="py-1.5 pl-1.5 pr-5">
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
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
