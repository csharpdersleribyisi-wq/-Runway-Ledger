import React, { useMemo, useState } from 'react';
import { MonthlyProjection } from '../types/model';
import { formatCurrency, formatSignedCurrency } from '../lib/formatters';

interface MonthlyLedgerProps {
  months: MonthlyProjection[];
  breakEvenMonthIndex: number | null;
  zeroCashMonthIndex: number | null;
}

type LedgerFilter = 'all' | 'burning' | 'profitable';

export const MonthlyLedger: React.FC<MonthlyLedgerProps> = ({
  months,
  breakEvenMonthIndex,
  zeroCashMonthIndex,
}) => {
  const [filter, setFilter] = useState<LedgerFilter>('all');

  const filtered = useMemo(() => {
    if (filter === 'burning') return months.filter((m) => m.netBurn > 0);
    if (filter === 'profitable') return months.filter((m) => m.netBurn <= 0);
    return months;
  }, [months, filter]);

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Month-by-Month Financial Ledger
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {months.length}-month SaaS revenue bridge, fully-loaded expenses, net burn, and ending
            cash balance.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          {(
            [
              { id: 'all', label: `All (${months.length})` },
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

      {filtered.length === 0 ? (
        <div className="p-10 text-center text-sm text-slate-500">
          No months match this filter in the current {months.length}-month horizon.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-right text-xs font-mono tabular-nums">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 font-sans text-[11px] font-semibold text-slate-500">
                <th className="py-2.5 pl-6 pr-3 text-left">Month</th>
                <th className="py-2.5 px-3 text-right">HC</th>
                <th className="py-2.5 px-3">New + Exp MRR</th>
                <th className="py-2.5 px-3">Churn</th>
                <th className="py-2.5 px-3">Ending MRR</th>
                <th className="py-2.5 px-3">Gross Profit</th>
                <th className="py-2.5 px-3">Payroll</th>
                <th className="py-2.5 px-3">OpEx + S&M</th>
                <th className="py-2.5 px-3">Net Cash Flow</th>
                <th className="py-2.5 pl-3 pr-6">Ending Cash</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((m) => {
                const isBreakEvenRow = breakEvenMonthIndex === m.monthIndex;
                const isZeroCashRow = zeroCashMonthIndex === m.monthIndex;
                return (
                  <tr
                    key={m.monthIndex}
                    className={`transition-colors hover:bg-slate-50 ${
                      isZeroCashRow
                        ? 'bg-red-50/70'
                        : isBreakEvenRow
                        ? 'bg-green-50/70'
                        : ''
                    }`}
                  >
                    <td className="py-2.5 pl-6 pr-3 text-left font-sans whitespace-nowrap">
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
                      {m.capitalInjection > 0 && (
                        <span className="ml-2 text-[11px] font-medium text-sky-700">
                          · +{formatCurrency(m.capitalInjection, true)} raise
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{m.activeHeadcount}</td>
                    <td className="py-2.5 px-3 text-teal-700">
                      +{formatCurrency(m.newMrr + m.expansionMrr)}
                    </td>
                    <td className="py-2.5 px-3 text-red-600">
                      -{formatCurrency(m.churnedMrr)}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-slate-900">
                      {formatCurrency(m.endingMrr)}
                    </td>
                    <td className="py-2.5 px-3 text-slate-700">
                      {formatCurrency(m.grossProfit)}
                    </td>
                    <td className="py-2.5 px-3 text-slate-700">
                      {formatCurrency(m.payrollCost)}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">
                      {formatCurrency(m.fixedOpex + m.marketingSpend)}
                    </td>
                    <td
                      className={`py-2.5 px-3 font-medium ${
                        m.netCashFlow >= 0 ? 'text-green-700' : 'text-amber-700'
                      }`}
                    >
                      {formatSignedCurrency(m.netCashFlow)}
                    </td>
                    <td
                      className={`py-2.5 pl-3 pr-6 font-semibold ${
                        m.endingCash <= 0 ? 'text-red-600' : 'text-slate-900'
                      }`}
                    >
                      {formatCurrency(m.endingCash)}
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
