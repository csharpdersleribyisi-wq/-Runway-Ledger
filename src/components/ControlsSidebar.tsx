import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { CashEvent, CashEventType, ModelInputs } from '../types/model';
import { formatCurrency, formatMonthYear } from '../lib/formatters';

interface SliderFieldProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: 'currency' | 'percent' | 'number';
  hint?: string;
  onChange: (value: number) => void;
}

const SliderField: React.FC<SliderFieldProps> = ({
  id,
  label,
  value,
  min,
  max,
  step,
  unit = 'number',
  hint,
  onChange,
}) => {
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^0-9.-]/g, '');
    if (raw === '' || raw === '-') return;
    const parsed = Number(raw);
    if (Number.isFinite(parsed)) {
      onChange(Math.max(0, parsed));
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-medium text-slate-700 truncate">
          {label}
        </label>
        <div className="relative flex items-center shrink-0">
          {unit === 'currency' && (
            <span className="pointer-events-none absolute left-2 text-xs font-mono text-slate-400">
              $
            </span>
          )}
          <input
            id={id}
            type="number"
            value={value}
            min={0}
            step={step}
            onChange={handleInputChange}
            className={`w-28 rounded-md border border-slate-200 bg-slate-50/60 py-1 text-right font-mono text-xs font-medium text-slate-900 tabular-nums transition-colors focus:border-teal-700 focus:bg-white focus:outline-none ${
              unit === 'currency' ? 'pl-5 pr-2' : unit === 'percent' ? 'pl-2 pr-6' : 'px-2'
            }`}
          />
          {unit === 'percent' && (
            <span className="pointer-events-none absolute right-2 text-xs font-mono text-slate-400">
              %
            </span>
          )}
        </div>
      </div>
      <input
        aria-label={`${label} slider`}
        type="range"
        min={min}
        max={max}
        step={step}
        value={Math.min(max, Math.max(min, value))}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
      />
      {hint && <p className="text-[11px] text-slate-500 leading-tight">{hint}</p>}
    </div>
  );
};

interface ControlsSidebarProps {
  inputs: ModelInputs;
  onChange: (patch: Partial<ModelInputs>) => void;
  activeHeadcountMonth1: number;
  month1Payroll: number;
  month1NetMrrGrowthPct: number;
  endingFounderOwnershipPct: number;
  endingEsopPoolPct: number;
  endingInvestorOwnershipPct: number;
  totalDilutionPct: number;
  unconvertedSafeAtHorizon: number;
  estimatedSafeOverhangDilutionPct: number;
  endingDebtAtHorizon: number;
  month12MarketingSpend: number;
  frozenHiresCount: number;
  totalSalesCommissionsAtHorizon: number;
}

export const ControlsSidebar: React.FC<ControlsSidebarProps> = ({
  inputs,
  onChange,
  activeHeadcountMonth1,
  month1Payroll,
  month1NetMrrGrowthPct,
  endingFounderOwnershipPct,
  endingEsopPoolPct,
  endingInvestorOwnershipPct,
  totalDilutionPct,
  unconvertedSafeAtHorizon,
  estimatedSafeOverhangDilutionPct,
  endingDebtAtHorizon,
  month12MarketingSpend,
  frozenHiresCount,
  totalSalesCommissionsAtHorizon,
}) => {
  const [showAddEvent, setShowAddEvent] = useState(false);
  const [evtLabel, setEvtLabel] = useState('');
  const [evtType, setEvtType] = useState<CashEventType>('raise');
  const [evtAmount, setEvtAmount] = useState(1500000);
  const [evtPreMoney, setEvtPreMoney] = useState(12000000);
  const [evtEsopPoolTarget, setEvtEsopPoolTarget] = useState(12);
  const [evtSafeCap, setEvtSafeCap] = useState(10000000);
  const [evtSafeDiscount, setEvtSafeDiscount] = useState(20);
  const [evtInterestRate, setEvtInterestRate] = useState(11);
  const [evtTermMonths, setEvtTermMonths] = useState(36);
  const [evtIoMonths, setEvtIoMonths] = useState(6);
  const [evtMonth, setEvtMonth] = useState(12);

  const effectiveMixArpu = inputs.segmentedRevenueEnabled
    ? (1 - inputs.enterpriseSharePct / 100) * inputs.arpu +
      (inputs.enterpriseSharePct / 100) * inputs.enterpriseArpu
    : inputs.arpu;

  const paidNewMrrMonthly =
    inputs.gtmLinkEnabled && inputs.cac > 0
      ? (inputs.monthlyMarketingSpend / inputs.cac) * effectiveMixArpu
      : 0;

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    const defaultLabel =
      evtType === 'raise'
        ? 'Planned Equity Raise'
        : evtType === 'safe'
        ? 'Bridge SAFE Note'
        : evtType === 'debt'
        ? 'Venture Debt Facility'
        : evtType === 'inflow'
        ? 'Grant / Tax Credit'
        : 'One-Time Cash Outflow';
    const created: CashEvent = {
      id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      label: evtLabel.trim() || defaultLabel,
      type: evtType,
      amount: Math.max(0, evtAmount),
      preMoneyValuation: evtType === 'raise' ? Math.max(0, evtPreMoney) : undefined,
      esopPoolTargetPct:
        evtType === 'raise' ? Math.min(35, Math.max(0, evtEsopPoolTarget)) : undefined,
      valuationCap: evtType === 'safe' ? Math.max(0, evtSafeCap) : undefined,
      safeDiscountPct: evtType === 'safe' ? Math.min(50, Math.max(0, evtSafeDiscount)) : undefined,
      interestRatePct: evtType === 'debt' ? Math.max(0, evtInterestRate) : undefined,
      termMonths: evtType === 'debt' ? Math.max(1, Math.round(evtTermMonths)) : undefined,
      interestOnlyMonths: evtType === 'debt' ? Math.max(0, Math.round(evtIoMonths)) : undefined,
      month: Math.max(1, Math.min(inputs.horizonMonths, Math.round(evtMonth))),
      enabled: true,
    };
    onChange({ cashEvents: [...inputs.cashEvents, created] });
    setEvtLabel('');
    setShowAddEvent(false);
  };

  const toggleEvent = (id: string) => {
    onChange({
      cashEvents: inputs.cashEvents.map((ev) =>
        ev.id === id ? { ...ev, enabled: !ev.enabled } : ev
      ),
    });
  };

  const updateEventMonth = (id: string, month: number) => {
    onChange({
      cashEvents: inputs.cashEvents.map((ev) =>
        ev.id === id
          ? { ...ev, month: Math.max(1, Math.min(inputs.horizonMonths, month)) }
          : ev
      ),
    });
  };

  const updateEventField = (id: string, patch: Partial<CashEvent>) => {
    onChange({
      cashEvents: inputs.cashEvents.map((ev) => (ev.id === id ? { ...ev, ...patch } : ev)),
    });
  };

  const removeEvent = (id: string) => {
    onChange({ cashEvents: inputs.cashEvents.filter((ev) => ev.id !== id) });
  };

  const sortedEvents = [...inputs.cashEvents].sort((a, b) => a.month - b.month);

  return (
    <aside className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
      {/* Section 1: Capital & Cash Events */}
      <div className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Capital & Cash Events</h2>
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            Start {formatMonthYear(inputs.startYear, inputs.startMonth, 0).short}
          </span>
        </div>

        <SliderField
          id="startingCash"
          label="Starting Cash Balance"
          value={inputs.startingCash}
          min={100000}
          max={10000000}
          step={50000}
          unit="currency"
          onChange={(v) => onChange({ startingCash: v })}
        />

        <SliderField
          id="startingFounderOwnershipPct"
          label="Starting Founder Ownership"
          value={inputs.startingFounderOwnershipPct}
          min={20}
          max={100}
          step={1}
          unit="percent"
          hint={
            totalDilutionPct > 0.05
              ? `Post-round ownership M${inputs.horizonMonths}: ${endingFounderOwnershipPct.toFixed(1)}% (-${totalDilutionPct.toFixed(1)}% diluted)`
              : unconvertedSafeAtHorizon > 0
              ? `Unconverted SAFE overhang ~${estimatedSafeOverhangDilutionPct.toFixed(1)}% at cap`
              : `No equity dilution modeled yet · ${endingFounderOwnershipPct.toFixed(1)}% retained`
          }
          onChange={(v) => {
            const maxFounders = Math.max(1, 100 - inputs.startingEsopPoolPct);
            onChange({
              startingFounderOwnershipPct: Math.min(maxFounders, Math.max(1, v)),
            });
          }}
        />

        <SliderField
          id="startingEsopPoolPct"
          label="Starting ESOP Option Pool"
          value={inputs.startingEsopPoolPct}
          min={0}
          max={30}
          step={1}
          unit="percent"
          hint={`M${inputs.horizonMonths} cap table: ${endingFounderOwnershipPct.toFixed(
            1
          )}% Founders · ${endingEsopPoolPct.toFixed(
            1
          )}% ESOP · ${endingInvestorOwnershipPct.toFixed(1)}% Investors`}
          onChange={(v) => {
            const clampedEsop = Math.min(30, Math.max(0, v));
            const maxFounders = Math.max(1, 100 - clampedEsop);
            onChange({
              startingEsopPoolPct: clampedEsop,
              startingFounderOwnershipPct: Math.min(
                inputs.startingFounderOwnershipPct,
                maxFounders
              ),
            });
          }}
        />

        {/* Multi-event Capital Rounds, SAFEs, Venture Debt & One-off Inflows/Outflows */}
        <div className="pt-1 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-700">
              Financing & Cash Events ({inputs.cashEvents.length})
            </span>
            <button
              type="button"
              onClick={() => setShowAddEvent((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{showAddEvent ? 'Close' : 'Add Event'}</span>
            </button>
          </div>

          {endingDebtAtHorizon > 0 && (
            <div className="flex items-center justify-between rounded-md bg-slate-50 border border-slate-200/80 px-2.5 py-1.5 text-[11px] text-slate-600">
              <span>Remaining Debt at M{inputs.horizonMonths}</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {formatCurrency(endingDebtAtHorizon, true)}
              </span>
            </div>
          )}

          {showAddEvent && (
            <form
              onSubmit={handleAddEvent}
              className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2.5 text-xs"
            >
              <input
                type="text"
                placeholder="e.g. Bridge SAFE, Venture Debt, Series A"
                value={evtLabel}
                onChange={(e) => setEvtLabel(e.target.value)}
                className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-700 focus:outline-none"
              />
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={evtType}
                  aria-label="Cash event type"
                  onChange={(e) => {
                    const nextType = e.target.value as CashEventType;
                    setEvtType(nextType);
                    if (nextType === 'outflow') setEvtAmount(35000);
                    else if (nextType === 'inflow') setEvtAmount(75000);
                    else if (nextType === 'safe') {
                      setEvtAmount(500000);
                      setEvtMonth(4);
                    } else if (nextType === 'debt') {
                      setEvtAmount(600000);
                      setEvtMonth(6);
                    } else if (nextType === 'raise') {
                      setEvtAmount(2500000);
                      setEvtMonth(12);
                    }
                  }}
                  className="rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800 focus:border-teal-700 focus:outline-none"
                >
                  <option value="raise">Equity Raise</option>
                  <option value="safe">SAFE Note</option>
                  <option value="debt">Venture Debt</option>
                  <option value="inflow">Inflow (+)</option>
                  <option value="outflow">Outflow (-)</option>
                </select>
                <input
                  type="number"
                  min={0}
                  step={25000}
                  value={evtAmount}
                  aria-label="Event dollar amount"
                  onChange={(e) => setEvtAmount(Math.max(0, Number(e.target.value) || 0))}
                  className="rounded-md border border-slate-200 bg-white px-2 py-1.5 text-right font-mono text-xs text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none"
                />
                <input
                  type="number"
                  min={1}
                  max={inputs.horizonMonths}
                  value={evtMonth}
                  aria-label="Event month"
                  onChange={(e) => setEvtMonth(Math.max(1, Number(e.target.value) || 1))}
                  className="rounded-md border border-slate-200 bg-white px-2 py-1.5 text-right font-mono text-xs text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none"
                />
              </div>

              {evtType === 'raise' && (
                <div className="grid grid-cols-2 gap-2 pt-0.5">
                  <label className="space-y-1">
                    <span className="block text-[11px] text-slate-600">
                      Pre-Money Val ($) ·{' '}
                      <span className="font-mono">
                        {evtPreMoney + evtAmount > 0
                          ? `${((evtAmount / (evtPreMoney + evtAmount)) * 100).toFixed(1)}% dil`
                          : '0%'}
                      </span>
                    </span>
                    <input
                      id="new-evt-premoney"
                      type="number"
                      min={0}
                      step={500000}
                      value={evtPreMoney}
                      onChange={(e) => setEvtPreMoney(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-right font-mono text-xs text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="block text-[11px] text-slate-600">ESOP Target (%)</span>
                    <input
                      id="new-evt-esop"
                      type="number"
                      min={0}
                      max={35}
                      step={1}
                      value={evtEsopPoolTarget}
                      onChange={(e) =>
                        setEvtEsopPoolTarget(Math.min(35, Math.max(0, Number(e.target.value) || 0)))
                      }
                      className="w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-right font-mono text-xs text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none"
                    />
                  </label>
                </div>
              )}

              {evtType === 'safe' && (
                <div className="grid grid-cols-2 gap-2 pt-0.5">
                  <label className="space-y-1">
                    <span className="block text-[11px] text-slate-600">Valuation Cap ($)</span>
                    <input
                      id="new-evt-safecap"
                      type="number"
                      min={0}
                      step={500000}
                      value={evtSafeCap}
                      onChange={(e) => setEvtSafeCap(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-right font-mono text-xs text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="block text-[11px] text-slate-600">Discount (%)</span>
                    <input
                      id="new-evt-safedisc"
                      type="number"
                      min={0}
                      max={50}
                      step={5}
                      value={evtSafeDiscount}
                      onChange={(e) =>
                        setEvtSafeDiscount(Math.min(50, Math.max(0, Number(e.target.value) || 0)))
                      }
                      className="w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-right font-mono text-xs text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none"
                    />
                  </label>
                </div>
              )}

              {evtType === 'debt' && (
                <div className="grid grid-cols-3 gap-2 pt-0.5">
                  <label className="space-y-1">
                    <span className="block text-[11px] text-slate-600">APR (%)</span>
                    <input
                      id="new-evt-debtapr"
                      type="number"
                      min={0}
                      max={35}
                      step={0.5}
                      value={evtInterestRate}
                      onChange={(e) =>
                        setEvtInterestRate(Math.max(0, Number(e.target.value) || 0))
                      }
                      className="w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-right font-mono text-xs text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="block text-[11px] text-slate-600">Term (Mo)</span>
                    <input
                      id="new-evt-debtterm"
                      type="number"
                      min={6}
                      max={60}
                      step={6}
                      value={evtTermMonths}
                      onChange={(e) =>
                        setEvtTermMonths(Math.max(1, Number(e.target.value) || 12))
                      }
                      className="w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-right font-mono text-xs text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="block text-[11px] text-slate-600">IO (Mo)</span>
                    <input
                      id="new-evt-debtio"
                      type="number"
                      min={0}
                      max={24}
                      step={1}
                      value={evtIoMonths}
                      onChange={(e) => setEvtIoMonths(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-right font-mono text-xs text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none"
                    />
                  </label>
                </div>
              )}

              <button
                type="submit"
                className="w-full rounded-md bg-teal-700 py-1.5 text-xs font-medium text-white hover:bg-teal-800 cursor-pointer"
              >
                Add Cash Event
              </button>
            </form>
          )}

          {sortedEvents.length === 0 ? (
            <p className="text-[11px] text-slate-400">
              No raises, SAFEs, debt, or one-off cash events scheduled.
            </p>
          ) : (
            <div className="space-y-1.5">
              {sortedEvents.map((evt) => {
                const preMoney = evt.preMoneyValuation || 0;
                const safeCap = evt.valuationCap || 0;
                const safeDisc = evt.safeDiscountPct ?? 20;
                const debtApr = evt.interestRatePct ?? 11;
                const debtTerm = evt.termMonths ?? 36;
                const debtIo = evt.interestOnlyMonths ?? 6;
                const dilutionPct =
                  evt.type === 'raise' && evt.amount > 0 && preMoney > 0
                    ? (evt.amount / (preMoney + evt.amount)) * 100
                    : evt.type === 'safe' && evt.amount > 0 && safeCap > 0
                    ? (evt.amount / (safeCap + evt.amount)) * 100
                    : 0;
                return (
                  <div
                    key={evt.id}
                    className={`rounded-md border border-slate-200 px-2.5 py-1.5 text-xs space-y-1.5 ${
                      evt.enabled ? 'bg-slate-50/60' : 'bg-slate-50/30 opacity-55'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={evt.enabled}
                          onChange={() => toggleEvent(evt.id)}
                          aria-label={`Toggle ${evt.label}`}
                          className="h-3.5 w-3.5 rounded border-slate-300 accent-teal-700 cursor-pointer shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="truncate font-medium text-slate-800">{evt.label}</div>
                          <div
                            className={`font-mono text-[11px] tabular-nums ${
                              evt.type === 'outflow'
                                ? 'text-amber-700'
                                : evt.type === 'debt'
                                ? 'text-slate-700'
                                : 'text-sky-700'
                            }`}
                          >
                            {evt.type === 'outflow' ? '-' : '+'}
                            {formatCurrency(evt.amount, true)}
                            {evt.type === 'raise' && dilutionPct > 0
                              ? ` · ${dilutionPct.toFixed(1)}% dil`
                              : evt.type === 'safe'
                              ? ` · SAFE ~${dilutionPct.toFixed(1)}% cap`
                              : evt.type === 'debt'
                              ? ` · ${debtApr}% / ${debtTerm}m`
                              : ''}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[11px] text-slate-400 font-mono">M</span>
                        <input
                          type="number"
                          min={1}
                          max={inputs.horizonMonths}
                          value={evt.month}
                          aria-label={`Month for ${evt.label}`}
                          onChange={(e) => updateEventMonth(evt.id, Number(e.target.value) || 1)}
                          className="w-11 rounded border border-slate-200 bg-white px-1 py-0.5 text-right font-mono text-[11px] text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => removeEvent(evt.id)}
                          aria-label={`Remove ${evt.label}`}
                          className="p-0.5 text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {evt.type === 'raise' && (
                      <div className="space-y-1.5 pl-5 text-[11px] text-slate-500">
                        <div className="flex items-center justify-between gap-2">
                          <span>Pre-Money / ESOP Pool</span>
                          <div className="flex items-center gap-1.5">
                            <div className="relative flex items-center">
                              <span className="pointer-events-none absolute left-1.5 font-mono text-slate-400">
                                $
                              </span>
                              <input
                                type="number"
                                min={0}
                                step={500000}
                                value={preMoney}
                                aria-label={`Pre-money valuation for ${evt.label}`}
                                onChange={(e) =>
                                  updateEventField(evt.id, {
                                    preMoneyValuation: Math.max(0, Number(e.target.value) || 0),
                                  })
                                }
                                className="w-24 rounded border border-slate-200 bg-white pl-4 pr-1 py-0.5 text-right font-mono text-[11px] text-slate-800 tabular-nums focus:border-teal-700 focus:outline-none"
                              />
                            </div>
                            <input
                              type="number"
                              min={0}
                              max={35}
                              step={1}
                              value={evt.esopPoolTargetPct ?? 0}
                              aria-label={`ESOP pool target for ${evt.label}`}
                              onChange={(e) =>
                                updateEventField(evt.id, {
                                  esopPoolTargetPct: Math.min(
                                    35,
                                    Math.max(0, Number(e.target.value) || 0)
                                  ),
                                })
                              }
                              className="w-11 rounded border border-slate-200 bg-white px-1 py-0.5 text-right font-mono text-[11px] text-slate-800 tabular-nums focus:border-teal-700 focus:outline-none"
                            />
                            <span className="font-mono">%</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {evt.type === 'safe' && (
                      <div className="flex items-center justify-between gap-2 pl-5 text-[11px] text-slate-500">
                        <span>Cap / Disc</span>
                        <div className="flex items-center gap-1.5">
                          <div className="relative flex items-center">
                            <span className="pointer-events-none absolute left-1.5 font-mono text-slate-400">
                              $
                            </span>
                            <input
                              type="number"
                              min={0}
                              step={500000}
                              value={safeCap}
                              aria-label={`SAFE valuation cap for ${evt.label}`}
                              onChange={(e) =>
                                updateEventField(evt.id, {
                                  valuationCap: Math.max(0, Number(e.target.value) || 0),
                                })
                              }
                              className="w-24 rounded border border-slate-200 bg-white pl-4 pr-1 py-0.5 text-right font-mono text-[11px] text-slate-800 tabular-nums focus:border-teal-700 focus:outline-none"
                            />
                          </div>
                          <input
                            type="number"
                            min={0}
                            max={50}
                            step={5}
                            value={safeDisc}
                            aria-label={`SAFE discount for ${evt.label}`}
                            onChange={(e) =>
                              updateEventField(evt.id, {
                                safeDiscountPct: Math.min(
                                  50,
                                  Math.max(0, Number(e.target.value) || 0)
                                ),
                              })
                            }
                            className="w-12 rounded border border-slate-200 bg-white px-1 py-0.5 text-right font-mono text-[11px] text-slate-800 tabular-nums focus:border-teal-700 focus:outline-none"
                          />
                          <span className="font-mono">%</span>
                        </div>
                      </div>
                    )}

                    {evt.type === 'debt' && (
                      <div className="flex items-center justify-between gap-2 pl-5 text-[11px] text-slate-500">
                        <span>APR / Term / IO</span>
                        <div className="flex items-center gap-1 font-mono">
                          <input
                            type="number"
                            min={0}
                            max={35}
                            step={0.5}
                            value={debtApr}
                            aria-label={`Debt APR for ${evt.label}`}
                            onChange={(e) =>
                              updateEventField(evt.id, {
                                interestRatePct: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-12 rounded border border-slate-200 bg-white px-1 py-0.5 text-right text-[11px] text-slate-800 tabular-nums focus:border-teal-700 focus:outline-none"
                          />
                          <span>%</span>
                          <input
                            type="number"
                            min={6}
                            max={60}
                            step={6}
                            value={debtTerm}
                            aria-label={`Debt term months for ${evt.label}`}
                            onChange={(e) =>
                              updateEventField(evt.id, {
                                termMonths: Math.max(1, Number(e.target.value) || 12),
                              })
                            }
                            className="w-11 rounded border border-slate-200 bg-white px-1 py-0.5 text-right text-[11px] text-slate-800 tabular-nums focus:border-teal-700 focus:outline-none"
                          />
                          <span>m</span>
                          <input
                            type="number"
                            min={0}
                            max={24}
                            step={1}
                            value={debtIo}
                            aria-label={`Debt interest-only months for ${evt.label}`}
                            onChange={(e) =>
                              updateEventField(evt.id, {
                                interestOnlyMonths: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-10 rounded border border-slate-200 bg-white px-1 py-0.5 text-right text-[11px] text-slate-800 tabular-nums focus:border-teal-700 focus:outline-none"
                          />
                          <span>IO</span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Section 2: Dynamic MRR Growth & Churn */}
      <div className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">MRR Growth & Churn</h2>
          <span
            className={`text-xs font-mono tabular-nums font-medium ${
              month1NetMrrGrowthPct >= 0 ? 'text-teal-700' : 'text-red-600'
            }`}
          >
            {month1NetMrrGrowthPct >= 0 ? '+' : ''}
            {month1NetMrrGrowthPct.toFixed(1)}% M1 net
          </span>
        </div>

        <SliderField
          id="startingMrr"
          label="Starting MRR"
          value={inputs.startingMrr}
          min={0}
          max={250000}
          step={1000}
          unit="currency"
          onChange={(v) => onChange({ startingMrr: v })}
        />

        <SliderField
          id="mrrGrowthRatePct"
          label="Organic New MRR Growth / mo"
          value={inputs.mrrGrowthRatePct}
          min={0}
          max={25}
          step={0.5}
          unit="percent"
          onChange={(v) => onChange({ mrrGrowthRatePct: v })}
        />

        <SliderField
          id="annualGrowthDecayPct"
          label="Annual Growth Decay (Taper)"
          value={inputs.annualGrowthDecayPct}
          min={0}
          max={5}
          step={0.25}
          unit="percent"
          hint="Reduces organic growth rate each year as revenue scales"
          onChange={(v) => onChange({ annualGrowthDecayPct: v })}
        />

        <SliderField
          id="monthlyChurnPct"
          label="Monthly Revenue Churn"
          value={inputs.monthlyChurnPct}
          min={0}
          max={15}
          step={0.1}
          unit="percent"
          onChange={(v) => onChange({ monthlyChurnPct: v })}
        />

        <SliderField
          id="expansionRatePct"
          label="Monthly Expansion MRR"
          value={inputs.expansionRatePct}
          min={0}
          max={8}
          step={0.1}
          unit="percent"
          onChange={(v) => onChange({ expansionRatePct: v })}
        />

        <SliderField
          id="grossMarginPct"
          label="Gross Margin"
          value={inputs.grossMarginPct}
          min={40}
          max={95}
          step={1}
          unit="percent"
          onChange={(v) => onChange({ grossMarginPct: v })}
        />

        <div className="pt-2 border-t border-slate-100 space-y-3">
          <label className="flex items-center justify-between text-xs font-medium text-slate-800 cursor-pointer">
            <span>Usage-Based Billing & Overage</span>
            <input
              type="checkbox"
              checked={Boolean(inputs.usageBillingEnabled)}
              onChange={(e) => onChange({ usageBillingEnabled: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 accent-teal-700 cursor-pointer"
            />
          </label>
          {inputs.usageBillingEnabled && (
            <div className="space-y-3 pl-2 border-l-2 border-teal-200">
              <SliderField
                id="usageShareOfMrrPct"
                label="Initial Usage Share of MRR"
                value={inputs.usageShareOfMrrPct ?? 20}
                min={5}
                max={60}
                step={5}
                unit="percent"
                onChange={(v) => onChange({ usageShareOfMrrPct: v })}
              />
              <SliderField
                id="usageGrowthRatePct"
                label="Monthly Usage Growth Rate"
                value={inputs.usageGrowthRatePct ?? 3}
                min={0}
                max={15}
                step={0.5}
                unit="percent"
                onChange={(v) => onChange({ usageGrowthRatePct: v })}
              />
            </div>
          )}
        </div>
      </div>

      {/* Section 3: GTM Linking & Unit Economics */}
      <div className="p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900">GTM & Unit Economics</h2>
          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={inputs.gtmLinkEnabled}
              onChange={(e) => onChange({ gtmLinkEnabled: e.target.checked })}
              className="h-3.5 w-3.5 rounded border-slate-300 accent-teal-700 cursor-pointer"
            />
            <span>Link GTM to MRR</span>
          </label>
        </div>

        <SliderField
          id="arpu"
          label={
            inputs.segmentedRevenueEnabled
              ? 'Self-Serve ARPU ($)'
              : 'Average Revenue / Account (ARPU)'
          }
          value={inputs.arpu}
          min={25}
          max={3000}
          step={10}
          unit="currency"
          onChange={(v) => onChange({ arpu: Math.max(1, v) })}
        />

        <div className="border-t border-slate-100 pt-3 space-y-3">
          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-800 cursor-pointer">
            <input
              id="segmentedRevenueEnabled"
              type="checkbox"
              checked={inputs.segmentedRevenueEnabled}
              onChange={(e) => onChange({ segmentedRevenueEnabled: e.target.checked })}
              className="h-3.5 w-3.5 rounded border-slate-300 accent-teal-700 cursor-pointer"
            />
            <span>Split Self-Serve vs. Enterprise</span>
          </label>

          {inputs.segmentedRevenueEnabled && (
            <div className="space-y-3.5 rounded-lg border border-slate-200/80 bg-slate-50/70 p-3">
              <SliderField
                id="enterpriseSharePct"
                label="Enterprise Bookings Mix"
                value={inputs.enterpriseSharePct}
                min={5}
                max={95}
                step={5}
                unit="percent"
                hint={`${100 - inputs.enterpriseSharePct}% Self-Serve · ${inputs.enterpriseSharePct}% Enterprise`}
                onChange={(v) =>
                  onChange({ enterpriseSharePct: Math.min(95, Math.max(5, v)) })
                }
              />

              <SliderField
                id="enterpriseArpu"
                label="Enterprise Monthly ARPU"
                value={inputs.enterpriseArpu}
                min={500}
                max={25000}
                step={100}
                unit="currency"
                onChange={(v) => onChange({ enterpriseArpu: Math.max(50, v) })}
              />

              <SliderField
                id="enterpriseChurnPct"
                label="Enterprise Monthly Churn"
                value={inputs.enterpriseChurnPct}
                min={0}
                max={10}
                step={0.1}
                unit="percent"
                onChange={(v) => onChange({ enterpriseChurnPct: Math.max(0, v) })}
              />

              <SliderField
                id="enterpriseSalesCycleMonths"
                label="Enterprise Sales Cycle Lag (Mo)"
                value={inputs.enterpriseSalesCycleMonths}
                min={0}
                max={9}
                step={1}
                hint="Delays Enterprise bookings into active MRR by N months"
                onChange={(v) =>
                  onChange({
                    enterpriseSalesCycleMonths: Math.min(12, Math.max(0, Math.round(v))),
                  })
                }
              />
            </div>
          )}
        </div>

        <SliderField
          id="cac"
          label="Target CAC per Customer"
          value={inputs.cac}
          min={100}
          max={10000}
          step={50}
          unit="currency"
          hint={
            inputs.gtmLinkEnabled
              ? `Paid S&M adds +${formatCurrency(paidNewMrrMonthly)}/mo new MRR`
              : 'Enable "Link GTM to MRR" to drive paid acquisition from S&M'
          }
          onChange={(v) => onChange({ cac: v })}
        />

        {inputs.gtmLinkEnabled && (
          <SliderField
            id="gtmRampMonths"
            label="GTM Rep Ramp Period (Months)"
            value={inputs.gtmRampMonths}
            min={1}
            max={6}
            step={1}
            hint="Months for new quota-carrying hires to reach 100% MRR quota"
            onChange={(v) => onChange({ gtmRampMonths: Math.max(1, Math.round(v)) })}
          />
        )}

        <div className="border-t border-slate-100 pt-3 space-y-4">
          <SliderField
            id="annualPrepaySharePct"
            label="Annual Prepay Contract Share"
            value={inputs.annualPrepaySharePct}
            min={0}
            max={80}
            step={5}
            unit="percent"
            hint="Collects 12 mo upfront cash on annual contracts while MRR recognizes evenly"
            onChange={(v) => onChange({ annualPrepaySharePct: Math.min(100, Math.max(0, v)) })}
          />

          {inputs.annualPrepaySharePct > 0 && (
            <SliderField
              id="annualDiscountPct"
              label="Annual Prepay Discount"
              value={inputs.annualDiscountPct}
              min={0}
              max={25}
              step={1}
              unit="percent"
              hint="Price discount granted for 12-month upfront cash billing"
              onChange={(v) => onChange({ annualDiscountPct: Math.min(50, Math.max(0, v)) })}
            />
          )}
        </div>
      </div>

      {/* Section 4: Operating Expenses */}
      <div className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Operating Expenses</h2>
          <span className="text-xs font-mono text-slate-500 tabular-nums">
            {activeHeadcountMonth1} HC · {formatCurrency(month1Payroll, true)}/mo
          </span>
        </div>

        <SliderField
          id="baseMonthlyOpex"
          label="Base Fixed OpEx / mo"
          value={inputs.baseMonthlyOpex}
          min={1000}
          max={100000}
          step={500}
          unit="currency"
          hint="Cloud hosting, legal, accounting, core tools"
          onChange={(v) => onChange({ baseMonthlyOpex: v })}
        />

        <SliderField
          id="variableOpexPerHead"
          label="Variable OpEx / Employee / mo"
          value={inputs.variableOpexPerHead}
          min={0}
          max={2000}
          step={50}
          unit="currency"
          hint="SaaS seats, laptops, travel & T&E scaling with headcount"
          onChange={(v) => onChange({ variableOpexPerHead: v })}
        />

        <SliderField
          id="monthlyMarketingSpend"
          label="Marketing S&M Floor / mo"
          value={inputs.monthlyMarketingSpend}
          min={0}
          max={100000}
          step={500}
          unit="currency"
          hint={
            inputs.marketingPctOfMrr > 0
              ? `Scales to ${formatCurrency(month12MarketingSpend, true)}/mo by M12 via ${inputs.marketingPctOfMrr}% of MRR`
              : 'Minimum monthly S&M floor'
          }
          onChange={(v) => onChange({ monthlyMarketingSpend: v })}
        />

        <SliderField
          id="marketingPctOfMrr"
          label="Dynamic S&M (% of MRR)"
          value={inputs.marketingPctOfMrr}
          min={0}
          max={40}
          step={1}
          unit="percent"
          hint="Uses max(S&M floor, MRR × %) each month"
          onChange={(v) => onChange({ marketingPctOfMrr: Math.max(0, v) })}
        />

        <SliderField
          id="payrollBurdenPct"
          label="Payroll Tax & Benefits Burden"
          value={inputs.payrollBurdenPct}
          min={0}
          max={35}
          step={1}
          unit="percent"
          hint="Applied on top of base annual salaries"
          onChange={(v) => onChange({ payrollBurdenPct: v })}
        />

        <SliderField
          id="annualSalaryRaisePct"
          label="Annual Merit / Salary Raise"
          value={inputs.annualSalaryRaisePct}
          min={0}
          max={12}
          step={0.5}
          unit="percent"
          hint="Compounds team salaries every 12 months (Year 2+)"
          onChange={(v) => onChange({ annualSalaryRaisePct: Math.min(20, Math.max(0, v)) })}
        />

        <SliderField
          id="salesCommissionPct"
          label="Sales Commission (% New ARR)"
          value={inputs.salesCommissionPct}
          min={0}
          max={25}
          step={1}
          unit="percent"
          hint={
            inputs.salesCommissionPct > 0
              ? `Adds ${formatCurrency(totalSalesCommissionsAtHorizon, true)} GTM variable comp over ${inputs.horizonMonths} mo`
              : 'Variable AE/SDR commission on new ARR booked'
          }
          onChange={(v) => onChange({ salesCommissionPct: Math.min(30, Math.max(0, v)) })}
        />

        <div className="border-t border-slate-100 pt-3 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-800 cursor-pointer">
              <input
                id="hiringCashFloorEnabled"
                type="checkbox"
                checked={inputs.hiringCashFloorEnabled}
                onChange={(e) => onChange({ hiringCashFloorEnabled: e.target.checked })}
                className="h-3.5 w-3.5 rounded border-slate-300 accent-teal-700 cursor-pointer"
              />
              <span>Cash-Crunch Hiring Guardrail</span>
            </label>
            {inputs.hiringCashFloorEnabled && frozenHiresCount > 0 && (
              <span className="font-mono text-[11px] font-medium text-amber-700 tabular-nums">
                {frozenHiresCount} frozen
              </span>
            )}
          </div>

          {inputs.hiringCashFloorEnabled && (
            <SliderField
              id="hiringCashFloor"
              label="Freeze New Hires Below Cash"
              value={inputs.hiringCashFloor}
              min={50000}
              max={1500000}
              step={25000}
              unit="currency"
              hint="Pauses unstarted hires whenever starting cash dips below floor"
              onChange={(v) => onChange({ hiringCashFloor: Math.max(0, v) })}
            />
          )}
        </div>
      </div>

      {/* Section 5: Working Capital & Invoicing Realism */}
      <div className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Working Capital & Collections</h2>
          <span className="text-xs font-mono text-slate-500 tabular-nums">
            {inputs.dsoDays}d DSO · {inputs.dpoDays}d DPO
          </span>
        </div>

        <SliderField
          id="dsoDays"
          label="Days Sales Outstanding (DSO)"
          value={inputs.dsoDays}
          min={0}
          max={90}
          step={5}
          unit="number"
          hint="Customer invoice collection delay (cash lags recognized MRR)"
          onChange={(v) => onChange({ dsoDays: Math.min(90, Math.max(0, Math.round(v))) })}
        />

        <SliderField
          id="delinquencyRatePct"
          label="Invoice Delinquency / Bad Debt"
          value={inputs.delinquencyRatePct}
          min={0}
          max={10}
          step={0.5}
          unit="percent"
          hint="Uncollectible invoices & payment default loss deduction"
          onChange={(v) => onChange({ delinquencyRatePct: Math.min(10, Math.max(0, v)) })}
        />

        <SliderField
          id="dpoDays"
          label="Days Payable Outstanding (DPO)"
          value={inputs.dpoDays}
          min={0}
          max={60}
          step={5}
          unit="number"
          hint="Vendor payment terms delay on non-payroll operating expenses"
          onChange={(v) => onChange({ dpoDays: Math.min(60, Math.max(0, Math.round(v))) })}
        />
      </div>
    </aside>
  );
};
