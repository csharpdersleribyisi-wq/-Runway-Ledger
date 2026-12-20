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
}

export const ControlsSidebar: React.FC<ControlsSidebarProps> = ({
  inputs,
  onChange,
  activeHeadcountMonth1,
  month1Payroll,
  month1NetMrrGrowthPct,
}) => {
  const [showAddEvent, setShowAddEvent] = useState(false);
  const [evtLabel, setEvtLabel] = useState('');
  const [evtType, setEvtType] = useState<CashEventType>('raise');
  const [evtAmount, setEvtAmount] = useState(500000);
  const [evtMonth, setEvtMonth] = useState(12);

  const paidNewMrrMonthly =
    inputs.gtmLinkEnabled && inputs.cac > 0
      ? (inputs.monthlyMarketingSpend / inputs.cac) * inputs.arpu
      : 0;

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    const defaultLabel =
      evtType === 'raise'
        ? 'Planned Equity Raise'
        : evtType === 'inflow'
        ? 'Grant / Tax Credit'
        : 'One-Time Cash Outflow';
    const created: CashEvent = {
      id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      label: evtLabel.trim() || defaultLabel,
      type: evtType,
      amount: Math.max(0, evtAmount),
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

        {/* Multi-event Capital Rounds & One-off Inflows/Outflows */}
        <div className="pt-1 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-700">
              Raises & One-Off Cash Events ({inputs.cashEvents.length})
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

          {showAddEvent && (
            <form
              onSubmit={handleAddEvent}
              className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2.5 text-xs"
            >
              <input
                type="text"
                placeholder="e.g. Seed Extension or R&D Refund"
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
                    if (nextType === 'outflow' && evtAmount === 500000) setEvtAmount(35000);
                    if (nextType === 'inflow' && evtAmount === 500000) setEvtAmount(75000);
                  }}
                  className="rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800 focus:border-teal-700 focus:outline-none"
                >
                  <option value="raise">Raise (+)</option>
                  <option value="inflow">Inflow (+)</option>
                  <option value="outflow">Outflow (-)</option>
                </select>
                <input
                  type="number"
                  min={0}
                  step={5000}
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
              No raises or one-off cash events scheduled.
            </p>
          ) : (
            <div className="space-y-1.5">
              {sortedEvents.map((evt) => (
                <div
                  key={evt.id}
                  className={`flex items-center justify-between gap-2 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs ${
                    evt.enabled ? 'bg-slate-50/60' : 'bg-slate-50/30 opacity-55'
                  }`}
                >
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
                          evt.type === 'outflow' ? 'text-amber-700' : 'text-sky-700'
                        }`}
                      >
                        {evt.type === 'outflow' ? '-' : '+'}
                        {formatCurrency(evt.amount, true)}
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
              ))}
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
          label="Average Revenue / Account (ARPU)"
          value={inputs.arpu}
          min={25}
          max={3000}
          step={10}
          unit="currency"
          onChange={(v) => onChange({ arpu: Math.max(1, v) })}
        />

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
          label="Marketing & S&M Spend / mo"
          value={inputs.monthlyMarketingSpend}
          min={0}
          max={100000}
          step={500}
          unit="currency"
          onChange={(v) => onChange({ monthlyMarketingSpend: v })}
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
      </div>
    </aside>
  );
};
