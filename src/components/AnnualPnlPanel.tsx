import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { ModelInputs, MonthlyProjection, PeriodPnlRow } from '../types/model';
import { buildPeriodPnlRollup, exportPnlRollupCsv } from '../lib/financialModel';
import { formatCurrency, formatPercent, formatSignedCurrency } from '../lib/formatters';

interface AnnualPnlPanelProps {
  inputs: ModelInputs;
  months: MonthlyProjection[];
  granularity: 'annual' | 'quarterly';
  onGranularityChange?: (next: 'annual' | 'quarterly') => void;
}

interface PnlLineSpec {
  id: string;
  label: string;
  section?: 'revenue' | 'opex' | 'summary' | 'metrics';
  indent?: boolean;
  emphasis?: 'normal' | 'subtotal' | 'total';
  render: (row: PeriodPnlRow) => string;
  colorClass?: (row: PeriodPnlRow) => string;
}

export const AnnualPnlPanel: React.FC<AnnualPnlPanelProps> = ({
  inputs,
  months,
  granularity,
  onGranularityChange,
}) => {
  const [compactNumbers, setCompactNumbers] = useState(granularity === 'quarterly');

  const rows = useMemo(
    () => buildPeriodPnlRollup(inputs, months, granularity),
    [inputs, months, granularity]
  );

  const lastRow = rows[rows.length - 1];
  const totalRevenue = rows.reduce((acc, r) => acc + r.recognizedRevenue, 0);
  const totalEbitda = rows.reduce((acc, r) => acc + r.ebitda, 0);
  const firstPositivePeriod = rows.find((r) => r.ebitda >= 0);

  const handleExportCsv = () => {
    const csv = exportPnlRollupCsv(rows, granularity);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeName = inputs.scenarioName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    link.href = url;
    link.download = `runway-ledger-${safeName || 'plan'}-${granularity}-pnl.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const fmtVal = (v: number) => formatCurrency(v, compactNumbers);
  const fmtNeg = (v: number) => (v > 0.5 ? `-${formatCurrency(v, compactNumbers)}` : '$0');
  const fmtSigned = (v: number) => formatSignedCurrency(v, compactNumbers);

  const lines: PnlLineSpec[] = [
    {
      id: 'rev',
      label: 'Recognized Revenue (MRR)',
      section: 'revenue',
      render: (r) => fmtVal(r.recognizedRevenue),
      colorClass: () => 'text-slate-900',
    },
    {
      id: 'bad-debt',
      label: 'Bad Debt / Delinquency',
      indent: true,
      render: (r) => fmtNeg(r.badDebtExpense),
      colorClass: (r) => (r.badDebtExpense > 0.5 ? 'text-red-600' : 'text-slate-400'),
    },
    {
      id: 'net-rev',
      label: 'Net Revenue',
      emphasis: 'subtotal',
      render: (r) => fmtVal(r.netRevenue),
      colorClass: () => 'text-slate-900 font-semibold',
    },
    {
      id: 'cogs',
      label: 'Cost of Goods Sold (COGS)',
      indent: true,
      render: (r) => fmtNeg(r.cogs),
      colorClass: () => 'text-slate-600',
    },
    {
      id: 'gp',
      label: 'Gross Profit',
      emphasis: 'subtotal',
      render: (r) => fmtVal(r.grossProfit),
      colorClass: () => 'text-teal-900 font-semibold',
    },
    {
      id: 'gm-pct',
      label: 'Gross Margin (%)',
      indent: true,
      render: (r) => formatPercent(r.grossMarginPct, 1),
      colorClass: () => 'text-slate-500',
    },
    {
      id: 'payroll',
      label: 'Payroll & Burden',
      section: 'opex',
      indent: true,
      render: (r) => fmtNeg(r.payrollCost),
      colorClass: () => 'text-slate-700',
    },
    {
      id: 'commissions',
      label: 'Sales Commissions',
      indent: true,
      render: (r) => fmtNeg(r.salesCommissionCost),
      colorClass: (r) => (r.salesCommissionCost > 0.5 ? 'text-slate-700' : 'text-slate-400'),
    },
    {
      id: 'marketing',
      label: 'Marketing S&M',
      indent: true,
      render: (r) => fmtNeg(r.marketingSpend),
      colorClass: () => 'text-slate-700',
    },
    {
      id: 'fixed-var',
      label: 'Fixed & Variable OpEx',
      indent: true,
      render: (r) => fmtNeg(r.fixedAndVarOpex),
      colorClass: () => 'text-slate-700',
    },
    {
      id: 'total-opex',
      label: 'Total OpEx',
      emphasis: 'subtotal',
      render: (r) => fmtNeg(r.totalOpex),
      colorClass: () => 'text-slate-900 font-semibold',
    },
    {
      id: 'ebitda',
      label: 'EBITDA (Operating Income)',
      section: 'summary',
      emphasis: 'total',
      render: (r) => fmtSigned(r.ebitda),
      colorClass: (r) => (r.ebitda >= 0 ? 'text-green-700 font-semibold' : 'text-amber-700 font-semibold'),
    },
    {
      id: 'ebitda-margin',
      label: 'EBITDA Margin (%)',
      indent: true,
      render: (r) => `${r.ebitdaMarginPct >= 0 ? '+' : ''}${formatPercent(r.ebitdaMarginPct, 1)}`,
      colorClass: (r) => (r.ebitdaMarginPct >= 0 ? 'text-green-700' : 'text-slate-500'),
    },
    {
      id: 'debt-int',
      label: 'Debt Interest Expense',
      indent: true,
      render: (r) => fmtNeg(r.debtInterestPaid),
      colorClass: (r) => (r.debtInterestPaid > 0.5 ? 'text-slate-600' : 'text-slate-400'),
    },
    {
      id: 'net-income',
      label: 'Net Income',
      emphasis: 'subtotal',
      render: (r) => fmtSigned(r.netIncome),
      colorClass: (r) => (r.netIncome >= 0 ? 'text-green-700 font-semibold' : 'text-red-600 font-semibold'),
    },
    {
      id: 'cash-collected',
      label: 'Cash Collected (incl. Prepay & DSO)',
      section: 'metrics',
      render: (r) => fmtVal(r.cashCollected),
      colorClass: () => 'text-teal-800',
    },
    {
      id: 'capital',
      label: 'Capital Injections / Events',
      render: (r) => (Math.abs(r.capitalInjection) > 0.5 ? fmtSigned(r.capitalInjection) : '—'),
      colorClass: (r) =>
        r.capitalInjection > 0 ? 'text-sky-700' : r.capitalInjection < 0 ? 'text-amber-700' : 'text-slate-400',
    },
    {
      id: 'ending-cash',
      label: 'Ending Cash Balance',
      emphasis: 'subtotal',
      render: (r) => fmtVal(r.endingCash),
      colorClass: (r) => (r.endingCash <= 0 ? 'text-red-600 font-semibold' : 'text-slate-900 font-semibold'),
    },
    {
      id: 'ending-arr',
      label: 'Ending ARR',
      render: (r) => fmtVal(r.endingArr),
      colorClass: () => 'text-slate-900 font-medium',
    },
    {
      id: 'yoy-arr',
      label: 'YoY ARR Growth (%)',
      indent: true,
      render: (r) =>
        r.yoyArrGrowthPct !== null
          ? `${r.yoyArrGrowthPct >= 0 ? '+' : ''}${formatPercent(r.yoyArrGrowthPct, 0)}`
          : '—',
      colorClass: (r) =>
        r.yoyArrGrowthPct === null
          ? 'text-slate-400'
          : r.yoyArrGrowthPct >= 0
          ? 'text-teal-700'
          : 'text-red-600',
    },
    {
      id: 'hc',
      label: 'Ending Headcount (FTE)',
      render: (r) => String(r.endingHeadcount),
      colorClass: () => 'text-slate-700',
    },
    {
      id: 'arr-fte',
      label: 'ARR per Employee',
      render: (r) => formatCurrency(r.arrPerEmployee, true),
      colorClass: () => 'text-slate-700',
    },
    {
      id: 'rule-40',
      label: 'Rule of 40 (%)',
      emphasis: 'subtotal',
      render: (r) => (r.ruleOf40Pct !== null ? formatPercent(r.ruleOf40Pct, 0) : '—'),
      colorClass: (r) =>
        r.ruleOf40Pct === null
          ? 'text-slate-400'
          : r.ruleOf40Pct >= 40
          ? 'text-green-700 font-semibold'
          : 'text-slate-800',
    },
  ];

  return (
    <div className="space-y-4">
      {/* KPI Rollup Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500">
            Cumulative Recognized Revenue ({months.length}m)
          </div>
          <div className="mt-1 text-xl font-mono font-semibold text-slate-900 tabular-nums">
            {formatCurrency(totalRevenue, true)}
          </div>
          <div className="text-[11px] text-slate-500 font-mono">
            {rows.length} {granularity === 'annual' ? 'fiscal years' : 'quarters'}
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500">Cumulative EBITDA</div>
          <div
            className={`mt-1 text-xl font-mono font-semibold tabular-nums ${
              totalEbitda >= 0 ? 'text-green-700' : 'text-amber-700'
            }`}
          >
            {formatSignedCurrency(totalEbitda, true)}
          </div>
          <div className="text-[11px] text-slate-500">
            {firstPositivePeriod
              ? `EBITDA positive in ${firstPositivePeriod.label}`
              : 'Negative across horizon'}
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500">
            Ending ARR ({lastRow?.label || '—'})
          </div>
          <div className="mt-1 text-xl font-mono font-semibold text-slate-900 tabular-nums">
            {lastRow ? formatCurrency(lastRow.endingArr, true) : '—'}
          </div>
          <div className="text-[11px] text-slate-500 font-mono">
            {lastRow && lastRow.yoyArrGrowthPct !== null
              ? `${lastRow.yoyArrGrowthPct >= 0 ? '+' : ''}${lastRow.yoyArrGrowthPct.toFixed(0)}% YoY`
              : '—'}
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500">
            Final Period Rule of 40
          </div>
          <div
            className={`mt-1 text-xl font-mono font-semibold tabular-nums ${
              lastRow?.ruleOf40Pct !== null && (lastRow?.ruleOf40Pct ?? 0) >= 40
                ? 'text-green-700'
                : 'text-slate-900'
            }`}
          >
            {lastRow?.ruleOf40Pct !== null && lastRow?.ruleOf40Pct !== undefined
              ? formatPercent(lastRow.ruleOf40Pct, 0)
              : '—'}
          </div>
          <div className="text-[11px] text-slate-500 font-mono">
            {lastRow ? `${formatCurrency(lastRow.arrPerEmployee, true)} ARR / FTE` : '—'}
          </div>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          {onGranularityChange && (
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5">
              {(['annual', 'quarterly'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => onGranularityChange(g)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors cursor-pointer ${
                    granularity === g
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          )}
          <label className="inline-flex items-center gap-1.5 cursor-pointer select-none ml-1">
            <input
              type="checkbox"
              checked={compactNumbers}
              onChange={(e) => setCompactNumbers(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-300 accent-teal-700 cursor-pointer"
            />
            <span>Compact ($k/$M)</span>
          </label>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Export P&L CSV</span>
        </button>
      </div>

      {/* Transposed Income Statement Table */}
      <div className="overflow-x-auto rounded-lg border border-slate-200">
        <table className="w-full border-collapse text-right text-xs font-mono tabular-nums">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 font-sans text-[11px] font-semibold text-slate-600">
              <th className="sticky left-0 z-10 bg-slate-50 py-2.5 pl-4 pr-4 text-left min-w-[210px] border-r border-slate-200">
                Line Item ({granularity === 'annual' ? 'Fiscal Year' : 'Quarter'})
              </th>
              {rows.map((r) => (
                <th key={r.key} className="py-2.5 px-3 whitespace-nowrap min-w-[104px]">
                  <div className="text-slate-900">{r.label}</div>
                  <div className="font-mono text-[10px] font-normal text-slate-400">
                    M{r.monthStart}–M{r.monthEnd}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {lines.map((line) => {
              const isTotal = line.emphasis === 'total';
              const isSubtotal = line.emphasis === 'subtotal';
              const rowBg = isTotal
                ? 'bg-slate-100/80 border-t border-b border-slate-200'
                : isSubtotal
                ? 'bg-slate-50/70'
                : 'bg-white hover:bg-slate-50/60';
              const stickyBg = isTotal
                ? 'bg-slate-100'
                : isSubtotal
                ? 'bg-slate-50'
                : 'bg-white';

              return (
                <tr key={line.id} className={rowBg}>
                  <td
                    className={`sticky left-0 z-10 ${stickyBg} py-2 pl-4 pr-4 text-left font-sans border-r border-slate-200 whitespace-nowrap ${
                      line.indent ? 'pl-7 text-slate-600' : 'text-slate-900'
                    } ${isTotal || isSubtotal ? 'font-semibold' : 'font-normal'}`}
                  >
                    {line.label}
                  </td>
                  {rows.map((r) => (
                    <td
                      key={`${line.id}-${r.key}`}
                      className={`py-2 px-3 whitespace-nowrap ${
                        line.colorClass ? line.colorClass(r) : 'text-slate-800'
                      }`}
                    >
                      {line.render(r)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
