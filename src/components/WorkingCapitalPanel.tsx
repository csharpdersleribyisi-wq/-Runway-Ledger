import React, { useState } from 'react';
import {
  ArrowDownRight,
  Clock,
  DollarSign,
  Info,
  ShieldAlert,
  Wallet,
} from 'lucide-react';
import { ModelInputs, ModelSummary } from '../types/model';
import { formatCurrency } from '../lib/formatters';
import { WorkingCapitalChart } from './Charts';

interface WorkingCapitalPanelProps {
  inputs: ModelInputs;
  summary: ModelSummary;
}

export const WorkingCapitalPanel: React.FC<WorkingCapitalPanelProps> = ({
  inputs,
  summary,
}) => {
  const [selectedMonthIdx, setSelectedMonthIdx] = useState<number>(1);
  const selectedMonth =
    summary.months.find((m) => m.monthIndex === selectedMonthIdx) || summary.months[0];
  const horizonMonth = summary.months[summary.months.length - 1] || summary.months[0];

  const totalBadDebtHorizon = summary.months.reduce((acc, m) => acc + (m.badDebtExpense || 0), 0);
  const currentNetWorkingCapital =
    selectedMonth.endingCash +
    (selectedMonth.accountsReceivable || 0) -
    (selectedMonth.accountsPayable || 0);

  const horizonNetWorkingCapital =
    horizonMonth.endingCash +
    (horizonMonth.accountsReceivable || 0) -
    (horizonMonth.accountsPayable || 0);

  // Quick liquidity ratio: (Cash + AR) / (AP + Deferred Revenue)
  const currentLiabilities =
    (selectedMonth.accountsPayable || 0) + (selectedMonth.deferredRevenue || 0);
  const liquidAssets = selectedMonth.endingCash + (selectedMonth.accountsReceivable || 0);
  const quickRatio =
    currentLiabilities > 0 ? liquidAssets / currentLiabilities : Number.POSITIVE_INFINITY;

  return (
    <div className="space-y-6">
      {/* Executive Balance Sheet Overview Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-4 mb-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Working Capital & Balance Sheet Schedule
            </h2>
            <p className="text-sm text-slate-600">
              Accounts Receivable (AR), Accounts Payable (AP), unearned Deferred Revenue, and DSO/DPO
              cash collection lags.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
            <span>DSO: {inputs.dsoDays}d</span>
            <span>·</span>
            <span>DPO: {inputs.dpoDays}d</span>
            <span>·</span>
            <span>Delinquency: {inputs.delinquencyRatePct}%</span>
          </div>
        </div>

        {/* 4 Balance Sheet Core Tiles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-1">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span className="flex items-center gap-1.5">
                <Wallet className="h-3.5 w-3.5 text-teal-700" />
                Ending Cash (M{selectedMonth.monthIndex})
              </span>
              <span className="font-mono text-[11px] text-slate-400">{selectedMonth.dateLabel}</span>
            </div>
            <div className="text-2xl font-mono font-semibold text-slate-900 tabular-nums">
              {formatCurrency(selectedMonth.endingCash, true)}
            </div>
            <div className="text-xs text-slate-500">
              M{inputs.horizonMonths} horizon:{' '}
              <span className="font-mono font-medium text-slate-800">
                {formatCurrency(horizonMonth.endingCash, true)}
              </span>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-1">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-sky-600" />
                Accounts Receivable (AR)
              </span>
              <span className="font-mono text-[11px] text-sky-700">{inputs.dsoDays}d DSO</span>
            </div>
            <div className="text-2xl font-mono font-semibold text-sky-900 tabular-nums">
              {formatCurrency(selectedMonth.accountsReceivable || 0, true)}
            </div>
            <div className="text-xs text-slate-500">
              Invoiced billings pending bank settlement
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-1">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span className="flex items-center gap-1.5">
                <ArrowDownRight className="h-3.5 w-3.5 text-amber-600" />
                Accounts Payable (AP)
              </span>
              <span className="font-mono text-[11px] text-amber-700">{inputs.dpoDays}d DPO</span>
            </div>
            <div className="text-2xl font-mono font-semibold text-amber-900 tabular-nums">
              {formatCurrency(selectedMonth.accountsPayable || 0, true)}
            </div>
            <div className="text-xs text-slate-500">
              Vendor OpEx deferred via payment terms
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-1">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span className="flex items-center gap-1.5">
                <DollarSign className="h-3.5 w-3.5 text-teal-700" />
                Net Working Capital
              </span>
              <span className="font-mono text-[11px] text-slate-400">Cash + AR - AP</span>
            </div>
            <div
              className={`text-2xl font-mono font-semibold tabular-nums ${
                currentNetWorkingCapital >= 0 ? 'text-teal-900' : 'text-red-700'
              }`}
            >
              {formatCurrency(currentNetWorkingCapital, true)}
            </div>
            <div className="text-xs text-slate-500">
              Horizon M{inputs.horizonMonths}: {formatCurrency(horizonNetWorkingCapital, true)}
            </div>
          </div>
        </div>

        {/* Secondary Metrics Strip: Deferred Revenue, Bad Debt & Quick Ratio */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-slate-100 pt-4 text-xs">
          <div className="space-y-1">
            <div className="text-slate-500 font-medium flex items-center gap-1">
              <span>Deferred Revenue Balance</span>
              <span
                className="cursor-help text-slate-400"
                title="Unearned upfront cash collected from annual prepay contracts amortized over 12 months"
              >
                <Info className="h-3 w-3" />
              </span>
            </div>
            <div className="text-lg font-mono font-semibold text-slate-900 tabular-nums">
              {formatCurrency(selectedMonth.deferredRevenue || 0, true)}
            </div>
            <p className="text-[11px] text-slate-500">
              {inputs.annualPrepaySharePct}% of customer bookings pay 12 months upfront
            </p>
          </div>

          <div className="space-y-1">
            <div className="text-slate-500 font-medium flex items-center gap-1">
              <span>Invoice Delinquency / Bad Debt</span>
              <ShieldAlert className="h-3 w-3 text-red-500" />
            </div>
            <div className="text-lg font-mono font-semibold text-red-700 tabular-nums">
              -{formatCurrency(totalBadDebtHorizon, true)}
            </div>
            <p className="text-[11px] text-slate-500">
              {inputs.delinquencyRatePct}% loss rate on monthly recurring billings
            </p>
          </div>

          <div className="space-y-1">
            <div className="text-slate-500 font-medium">Quick Liquidity Ratio</div>
            <div className="text-lg font-mono font-semibold text-slate-900 tabular-nums">
              {Number.isFinite(quickRatio) ? `${quickRatio.toFixed(2)}x` : '—'}
            </div>
            <p className="text-[11px] text-slate-500">
              (Cash + AR) / (AP + Deferred Revenue) at M{selectedMonth.monthIndex}
            </p>
          </div>
        </div>
      </div>

      {/* Live Working Capital Balance Sheet Chart */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Balance Sheet & Working Capital Trajectory
            </h3>
            <p className="text-xs text-slate-500">
              Cash reserve alongside Accounts Receivable (DSO drag), Deferred Revenue (annual prepay float), and Accounts Payable (DPO terms).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-3 bg-teal-700 inline-block" />
              Ending Cash
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-3 bg-sky-600 inline-block" />
              AR ({inputs.dsoDays}d)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0 w-3 border-t-2 border-dashed border-indigo-600 inline-block" />
              Deferred Rev
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-3 bg-amber-600 inline-block" />
              AP ({inputs.dpoDays}d)
            </span>
          </div>
        </div>
        <WorkingCapitalChart months={summary.months} />
      </div>

      {/* Monthly Balance Sheet Schedule Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Monthly Balance Sheet & Collections Schedule
            </h3>
            <p className="text-xs text-slate-500">
              Tracking Accounts Receivable collections, Accounts Payable deferrals, and unearned Deferred Revenue waterfall.
            </p>
          </div>
          <div className="text-xs text-slate-500 font-mono">
            Click any row to inspect Month KPIs above
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-right text-xs font-mono tabular-nums">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 font-sans text-[11px] font-semibold text-slate-500">
                <th className="py-2.5 pl-5 pr-2 text-left">Month</th>
                <th className="py-2.5 px-2">Ending Cash</th>
                <th className="py-2.5 px-2">Accounts Receivable</th>
                <th className="py-2.5 px-2">Cash Collected</th>
                <th className="py-2.5 px-2">Accounts Payable</th>
                <th className="py-2.5 px-2">Net Working Capital</th>
                <th className="py-2.5 px-2">Deferred Revenue</th>
                <th className="py-2.5 pl-2 pr-5">Bad Debt Loss</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {summary.months.map((m) => {
                const isSelected = m.monthIndex === selectedMonthIdx;
                const nwc =
                  m.endingCash + (m.accountsReceivable || 0) - (m.accountsPayable || 0);

                return (
                  <tr
                    key={m.monthIndex}
                    onClick={() => setSelectedMonthIdx(m.monthIndex)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-teal-50/60 font-medium'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-2.5 pl-5 pr-2 text-left font-sans whitespace-nowrap">
                      <span className="font-mono text-slate-400 mr-2">
                        M{String(m.monthIndex).padStart(2, '0')}
                      </span>
                      <span className="text-slate-900 font-medium">{m.dateLabel}</span>
                    </td>
                    <td className="py-2.5 px-2 text-slate-900 font-semibold">
                      {formatCurrency(m.endingCash)}
                    </td>
                    <td className="py-2.5 px-2 text-sky-800">
                      {formatCurrency(m.accountsReceivable || 0)}
                    </td>
                    <td className="py-2.5 px-2 text-teal-700">
                      {formatCurrency(m.cashCollected)}
                    </td>
                    <td className="py-2.5 px-2 text-amber-800">
                      {formatCurrency(m.accountsPayable || 0)}
                    </td>
                    <td
                      className={`py-2.5 px-2 font-semibold ${
                        nwc >= 0 ? 'text-teal-900' : 'text-red-600'
                      }`}
                    >
                      {formatCurrency(nwc)}
                    </td>
                    <td className="py-2.5 px-2 text-slate-700">
                      {formatCurrency(m.deferredRevenue || 0)}
                    </td>
                    <td className="py-2.5 pl-2 pr-5 text-red-600">
                      {(m.badDebtExpense || 0) > 0
                        ? `-${formatCurrency(m.badDebtExpense)}`
                        : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
