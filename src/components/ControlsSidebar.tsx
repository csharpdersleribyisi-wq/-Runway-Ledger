import React from 'react';
import { ModelInputs } from '../types/model';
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
}

export const ControlsSidebar: React.FC<ControlsSidebarProps> = ({
  inputs,
  onChange,
  activeHeadcountMonth1,
  month1Payroll,
}) => {
  const netMrrGrowth =
    inputs.mrrGrowthRatePct + inputs.expansionRatePct - inputs.monthlyChurnPct;
  const raiseDateLabel = formatMonthYear(
    inputs.startYear,
    inputs.startMonth,
    inputs.plannedRaiseMonth - 1
  ).full;

  return (
    <aside className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
      {/* Section 1: Capital */}
      <div className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Capital & Horizon</h2>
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

        <div className="pt-1 space-y-3">
          <SliderField
            id="plannedRaiseAmount"
            label="Planned Raise / Bridge"
            value={inputs.plannedRaiseAmount}
            min={0}
            max={5000000}
            step={50000}
            unit="currency"
            hint={
              inputs.plannedRaiseAmount > 0
                ? `Injected in Month ${inputs.plannedRaiseMonth} (${raiseDateLabel})`
                : 'Optional future equity or bridge injection'
            }
            onChange={(v) => onChange({ plannedRaiseAmount: v })}
          />

          {inputs.plannedRaiseAmount > 0 && (
            <SliderField
              id="plannedRaiseMonth"
              label="Raise Arrival Month"
              value={inputs.plannedRaiseMonth}
              min={1}
              max={inputs.horizonMonths}
              step={1}
              hint={`Target close: ${raiseDateLabel}`}
              onChange={(v) =>
                onChange({
                  plannedRaiseMonth: Math.max(1, Math.min(inputs.horizonMonths, Math.round(v))),
                })
              }
            />
          )}
        </div>
      </div>

      {/* Section 2: Revenue & Growth */}
      <div className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">MRR Growth & Churn</h2>
          <span
            className={`text-xs font-mono tabular-nums font-medium ${
              netMrrGrowth >= 0 ? 'text-teal-700' : 'text-red-600'
            }`}
          >
            {netMrrGrowth >= 0 ? '+' : ''}
            {netMrrGrowth.toFixed(1)}% net MoM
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
          label="Gross New MRR Growth / mo"
          value={inputs.mrrGrowthRatePct}
          min={0}
          max={30}
          step={0.5}
          unit="percent"
          onChange={(v) => onChange({ mrrGrowthRatePct: v })}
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

      {/* Section 3: Unit Economics Drivers */}
      <div className="p-5 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900">Unit Economics Inputs</h2>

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
          onChange={(v) => onChange({ cac: v })}
        />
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
          hint="Cloud hosting, software, legal, accounting, office"
          onChange={(v) => onChange({ baseMonthlyOpex: v })}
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
