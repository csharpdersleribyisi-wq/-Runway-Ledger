import React, { useState } from 'react';
import { Plus, Trash2, Users } from 'lucide-react';
import { Department, HireTriggerType, PlannedHire } from '../types/model';
import { formatCurrency, formatMonthYear } from '../lib/formatters';

interface HiringPlanProps {
  hires: PlannedHire[];
  resolvedHireStartMonths: Record<string, number | null>;
  frozenHireIds: string[];
  delayedHireIds: string[];
  hiringCashFloorEnabled: boolean;
  hiringCashFloor: number;
  horizonMonths: number;
  startYear: number;
  startMonth: number;
  payrollBurdenPct: number;
  gtmLinkEnabled: boolean;
  gtmRampMonths: number;
  onUpdateHires: (hires: PlannedHire[]) => void;
  onToggleCashFloor: (enabled: boolean) => void;
}

const QUICK_TEMPLATES: Array<{
  role: string;
  department: Department;
  annualSalary: number;
  monthlyNewMrrQuota: number;
  triggerType: HireTriggerType;
  mrrTriggerThreshold: number;
}> = [
  { role: 'Senior Software Engineer', department: 'Engineering', annualSalary: 165000, monthlyNewMrrQuota: 0, triggerType: 'month', mrrTriggerThreshold: 0 },
  { role: 'Account Executive', department: 'Go-to-Market', annualSalary: 135000, monthlyNewMrrQuota: 5500, triggerType: 'mrr', mrrTriggerThreshold: 60000 },
  { role: 'Product Designer', department: 'Product & Design', annualSalary: 145000, monthlyNewMrrQuota: 0, triggerType: 'month', mrrTriggerThreshold: 0 },
  { role: 'Product Manager', department: 'Product & Design', annualSalary: 155000, monthlyNewMrrQuota: 0, triggerType: 'mrr', mrrTriggerThreshold: 80000 },
  { role: 'Customer Success Manager', department: 'Go-to-Market', annualSalary: 105000, monthlyNewMrrQuota: 1500, triggerType: 'mrr', mrrTriggerThreshold: 90000 },
];

const DEPARTMENTS: Department[] = [
  'Engineering',
  'Product & Design',
  'Go-to-Market',
  'Operations',
];

export const HiringPlan: React.FC<HiringPlanProps> = ({
  hires,
  resolvedHireStartMonths,
  frozenHireIds,
  delayedHireIds,
  hiringCashFloorEnabled,
  hiringCashFloor,
  horizonMonths,
  startYear,
  startMonth,
  payrollBurdenPct,
  gtmLinkEnabled,
  gtmRampMonths,
  onUpdateHires,
  onToggleCashFloor,
}) => {
  const [newRole, setNewRole] = useState('');
  const [newDept, setNewDept] = useState<Department>('Engineering');
  const [newSalary, setNewSalary] = useState(150000);
  const [newCount, setNewCount] = useState(1);
  const [newTriggerType, setNewTriggerType] = useState<HireTriggerType>('month');
  const [newStartMonth, setNewStartMonth] = useState(6);
  const [newMrrThreshold, setNewMrrThreshold] = useState(60000);
  const [newQuota, setNewQuota] = useState(0);

  const burdenMult = 1 + payrollBurdenPct / 100;

  const isActiveInHorizon = (h: PlannedHire) => {
    if (!h.enabled) return false;
    const resolved = resolvedHireStartMonths[h.id];
    return resolved !== null && resolved !== undefined && resolved <= horizonMonths;
  };

  const activeHeadcountTotal = hires
    .filter(isActiveInHorizon)
    .reduce((sum, h) => sum + h.count, 0);

  const peakMonthlyPayroll = hires
    .filter(isActiveInHorizon)
    .reduce((sum, h) => sum + h.count * (h.annualSalary / 12) * burdenMult, 0);

  const totalGtmQuotaMonthly = hires
    .filter(isActiveInHorizon)
    .reduce((sum, h) => sum + h.count * (h.monthlyNewMrrQuota || 0), 0);

  const handleAddHire = (e: React.FormEvent) => {
    e.preventDefault();
    const roleName = newRole.trim() || `${newDept} Hire`;
    const created: PlannedHire = {
      id: `hire-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: roleName,
      department: newDept,
      annualSalary: Math.max(20000, newSalary),
      count: Math.max(1, Math.round(newCount)),
      startMonth: Math.max(1, Math.min(horizonMonths, Math.round(newStartMonth))),
      triggerType: newTriggerType,
      mrrTriggerThreshold: Math.max(0, newMrrThreshold),
      enabled: true,
      monthlyNewMrrQuota: Math.max(0, newQuota),
    };
    onUpdateHires([...hires, created]);
    setNewRole('');
  };

  const handleQuickAdd = (tpl: (typeof QUICK_TEMPLATES)[number]) => {
    const maxCurrentMonth = hires.reduce((mx, h) => Math.max(mx, h.startMonth), 1);
    const suggestedMonth = Math.min(horizonMonths, Math.max(2, maxCurrentMonth + 2));
    const created: PlannedHire = {
      id: `hire-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: tpl.role,
      department: tpl.department,
      annualSalary: tpl.annualSalary,
      count: 1,
      startMonth: suggestedMonth,
      triggerType: tpl.triggerType,
      mrrTriggerThreshold: tpl.mrrTriggerThreshold,
      enabled: true,
      monthlyNewMrrQuota: tpl.monthlyNewMrrQuota,
    };
    onUpdateHires([...hires, created]);
  };

  const updateHire = (id: string, patch: Partial<PlannedHire>) => {
    onUpdateHires(hires.map((h) => (h.id === id ? { ...h, ...patch } : h)));
  };

  const deleteHire = (id: string) => {
    onUpdateHires(hires.filter((h) => h.id !== id));
  };

  const sortedHires = [...hires].sort((a, b) => {
    const aMonth = resolvedHireStartMonths[a.id] ?? 999;
    const bMonth = resolvedHireStartMonths[b.id] ?? 999;
    return aMonth - bMonth;
  });

  return (
    <div className="space-y-6">
      {/* Header Summary Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Planned Hiring Schedule by Month or MRR Milestone
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Schedule hires on a fixed month or gate them behind an MRR milestone ({gtmRampMonths}-mo
              GTM ramp when linked).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-right font-mono tabular-nums">
            <div>
              <div className="text-xs font-sans text-slate-500">Triggered Headcount</div>
              <div className="text-xl font-semibold text-slate-900">{activeHeadcountTotal}</div>
            </div>
            <div className="h-8 w-px bg-slate-200" />
            <div>
              <div className="text-xs font-sans text-slate-500">
                Full-Scale Payroll (+{payrollBurdenPct}%)
              </div>
              <div className="text-xl font-semibold text-slate-900">
                {formatCurrency(peakMonthlyPayroll)}/mo
              </div>
            </div>
            {gtmLinkEnabled && (
              <>
                <div className="h-8 w-px bg-slate-200" />
                <div>
                  <div className="text-xs font-sans text-slate-500">GTM New MRR Capacity</div>
                  <div className="text-xl font-semibold text-teal-700">
                    +{formatCurrency(totalGtmQuotaMonthly)}/mo
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Quick-Add Role Buttons + Cash Guardrail Status */}
        <div className="pt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500 mr-1">Quick add role:</span>
            {QUICK_TEMPLATES.map((tpl) => (
              <button
                key={tpl.role}
                type="button"
                onClick={() => handleQuickAdd(tpl)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-teal-600 hover:bg-teal-50 hover:text-teal-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{tpl.role}</span>
                <span className="font-mono text-slate-400">
                  {tpl.triggerType === 'mrr'
                    ? `@ ${formatCurrency(tpl.mrrTriggerThreshold, true)}`
                    : formatCurrency(tpl.annualSalary, true)}
                </span>
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs text-slate-700 cursor-pointer whitespace-nowrap shrink-0">
            <input
              type="checkbox"
              checked={hiringCashFloorEnabled}
              onChange={(e) => onToggleCashFloor(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-300 accent-teal-700 cursor-pointer"
            />
            <span>
              Cash-floor freeze ({formatCurrency(hiringCashFloor, true)})
            </span>
            {hiringCashFloorEnabled && frozenHireIds.length > 0 && (
              <span className="font-mono font-semibold text-amber-700">
                · {frozenHireIds.length} frozen
              </span>
            )}
          </label>
        </div>
      </div>

      {/* Interactive Hiring Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {sortedHires.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="mx-auto h-8 w-8 text-slate-400" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900">No hires modeled yet</h3>
            <p className="mt-1 text-sm text-slate-500">
              Add your founding team and upcoming hires below to model fully-loaded payroll burn.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 pl-3 pr-1 w-8">On</th>
                  <th className="py-3 px-1.5 min-w-[140px]">Role / Title</th>
                  <th className="py-3 px-1.5 min-w-[126px]">Department</th>
                  <th className="py-3 px-1 w-12 text-right">Qty</th>
                  <th className="py-3 px-1.5 w-22 text-right">Salary/yr</th>
                  <th className="py-3 px-1.5 w-20 text-right">Quota/mo</th>
                  <th className="py-3 px-1.5 min-w-[200px]">Start Trigger</th>
                  <th className="py-3 px-1.5 w-20 text-right">Loaded/mo</th>
                  <th className="py-3 pl-1 pr-3 w-8 text-right"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {sortedHires.map((hire) => {
                  const monthlyLoaded =
                    hire.count * (hire.annualSalary / 12) * burdenMult;
                  const isMrrMode = hire.triggerType === 'mrr';
                  const resolvedMonth = resolvedHireStartMonths[hire.id];
                  const isFrozen = frozenHireIds.includes(hire.id);
                  const isDelayed = delayedHireIds.includes(hire.id);
                  const effectiveMonth = resolvedMonth ?? hire.startMonth;
                  const startDate = formatMonthYear(
                    startYear,
                    startMonth,
                    effectiveMonth - 1
                  ).short;

                  return (
                    <tr
                      key={hire.id}
                      className={`transition-colors hover:bg-slate-50/80 ${
                        !hire.enabled ? 'opacity-50 bg-slate-50/40' : isFrozen ? 'bg-amber-50/50' : ''
                      }`}
                    >
                      <td className="py-2.5 pl-3 pr-1">
                        <input
                          type="checkbox"
                          checked={hire.enabled}
                          aria-label={`Toggle ${hire.role}`}
                          onChange={(e) =>
                            updateHire(hire.id, { enabled: e.target.checked })
                          }
                          className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600 cursor-pointer accent-teal-700"
                        />
                      </td>
                      <td className="py-2.5 px-1.5">
                        <input
                          type="text"
                          value={hire.role}
                          aria-label="Role title"
                          onChange={(e) => updateHire(hire.id, { role: e.target.value })}
                          className="w-full min-w-[132px] rounded border border-transparent bg-transparent px-1.5 py-1 text-xs font-medium text-slate-900 hover:border-slate-200 focus:border-teal-700 focus:bg-white focus:outline-none"
                        />
                      </td>
                      <td className="py-2.5 px-1.5">
                        <select
                          value={hire.department}
                          aria-label="Department"
                          onChange={(e) =>
                            updateHire(hire.id, {
                              department: e.target.value as Department,
                            })
                          }
                          className="w-full min-w-[122px] rounded-md border border-slate-200 bg-white px-1.5 py-1 text-xs text-slate-700 focus:border-teal-700 focus:outline-none"
                        >
                          {DEPARTMENTS.map((dept) => (
                            <option key={dept} value={dept}>
                              {dept}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2.5 px-1 text-right">
                        <input
                          type="number"
                          min={1}
                          max={50}
                          value={hire.count}
                          aria-label="Headcount quantity"
                          onChange={(e) =>
                            updateHire(hire.id, {
                              count: Math.max(1, Math.round(Number(e.target.value) || 1)),
                            })
                          }
                          className="w-11 rounded-md border border-slate-200 bg-white px-1 py-1 text-right font-mono text-xs text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none"
                        />
                      </td>
                      <td className="py-2.5 px-1.5 text-right">
                        <div className="relative inline-flex items-center">
                          <span className="pointer-events-none absolute left-1.5 font-mono text-xs text-slate-400">
                            $
                          </span>
                          <input
                            type="number"
                            min={10000}
                            step={5000}
                            value={hire.annualSalary}
                            aria-label="Annual salary"
                            onChange={(e) =>
                              updateHire(hire.id, {
                                annualSalary: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-21 rounded-md border border-slate-200 bg-white pl-4 pr-1 py-1 text-right font-mono text-xs text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none"
                          />
                        </div>
                      </td>
                      <td className="py-2.5 px-1.5 text-right">
                        <div className="relative inline-flex items-center">
                          <span className="pointer-events-none absolute left-1.5 font-mono text-xs text-slate-400">
                            $
                          </span>
                          <input
                            type="number"
                            min={0}
                            step={500}
                            disabled={!gtmLinkEnabled}
                            value={hire.monthlyNewMrrQuota || 0}
                            aria-label={`Monthly MRR quota for ${hire.role}`}
                            onChange={(e) =>
                              updateHire(hire.id, {
                                monthlyNewMrrQuota: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className={`w-18 rounded-md border border-slate-200 bg-white pl-4 pr-1 py-1 text-right font-mono text-xs tabular-nums focus:border-teal-700 focus:outline-none ${
                              gtmLinkEnabled
                                ? 'text-teal-800'
                                : 'text-slate-400 bg-slate-50 cursor-not-allowed'
                            }`}
                          />
                        </div>
                      </td>
                      <td className="py-2.5 px-1.5">
                        <div className="flex items-center gap-1.5">
                          <select
                            aria-label={`Trigger type for ${hire.role}`}
                            value={isMrrMode ? 'mrr' : 'month'}
                            onChange={(e) =>
                              updateHire(hire.id, {
                                triggerType: e.target.value as HireTriggerType,
                                mrrTriggerThreshold:
                                  hire.mrrTriggerThreshold && hire.mrrTriggerThreshold > 0
                                    ? hire.mrrTriggerThreshold
                                    : 60000,
                              })
                            }
                            className="rounded border border-slate-200 bg-slate-50 px-1.5 py-1 text-[11px] font-medium text-slate-700 focus:border-teal-700 focus:outline-none"
                          >
                            <option value="month">Month</option>
                            <option value="mrr">At MRR</option>
                          </select>

                          {isMrrMode ? (
                            <div className="flex items-center gap-1.5">
                              <div className="relative inline-flex items-center">
                                <span className="pointer-events-none absolute left-1.5 font-mono text-[11px] text-slate-400">
                                  $
                                </span>
                                <input
                                  type="number"
                                  min={0}
                                  step={5000}
                                  value={hire.mrrTriggerThreshold || 0}
                                  aria-label={`MRR threshold for ${hire.role}`}
                                  onChange={(e) =>
                                    updateHire(hire.id, {
                                      mrrTriggerThreshold: Math.max(
                                        0,
                                        Number(e.target.value) || 0
                                      ),
                                    })
                                  }
                                  className="w-20 rounded border border-slate-200 bg-white pl-3.5 pr-1 py-1 text-right font-mono text-[11px] text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none"
                                />
                              </div>
                              <span
                                className={`font-mono text-[11px] whitespace-nowrap ${
                                  isFrozen
                                    ? 'text-amber-700 font-semibold'
                                    : resolvedMonth !== null && resolvedMonth !== undefined
                                    ? 'text-teal-700 font-medium'
                                    : 'text-slate-500'
                                }`}
                              >
                                {isFrozen
                                  ? 'Frozen (< floor)'
                                  : resolvedMonth !== null && resolvedMonth !== undefined
                                  ? isDelayed
                                    ? `Delayed → M${resolvedMonth}`
                                    : `→ M${resolvedMonth}`
                                  : 'Unmet'}
                              </span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="range"
                                min={1}
                                max={horizonMonths}
                                step={1}
                                value={Math.min(horizonMonths, hire.startMonth)}
                                aria-label={`Start month for ${hire.role}`}
                                onChange={(e) =>
                                  updateHire(hire.id, { startMonth: Number(e.target.value) })
                                }
                                className="w-14"
                              />
                              <span
                                className={`font-mono text-[11px] tabular-nums whitespace-nowrap ${
                                  isFrozen
                                    ? 'text-amber-700 font-semibold'
                                    : isDelayed
                                    ? 'text-amber-700'
                                    : 'text-slate-700'
                                }`}
                              >
                                {isFrozen
                                  ? `M${hire.startMonth} Frozen`
                                  : isDelayed
                                  ? `M${hire.startMonth} → M${resolvedMonth}`
                                  : `M${hire.startMonth} · ${startDate}`}
                              </span>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-1.5 text-right font-mono text-xs font-medium text-slate-900 tabular-nums whitespace-nowrap">
                        {hire.enabled && resolvedMonth !== null && resolvedMonth !== undefined
                          ? formatCurrency(monthlyLoaded)
                          : '$0'}
                      </td>
                      <td className="py-2.5 pl-1 pr-3 text-right">
                        <button
                          type="button"
                          onClick={() => deleteHire(hire.id)}
                          aria-label={`Remove ${hire.role}`}
                          className="rounded p-1 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Custom Hire Add Form */}
        <form
          onSubmit={handleAddHire}
          className="border-t border-slate-200 bg-slate-50/70 px-5 py-4 flex flex-wrap items-end gap-3"
        >
          <div className="flex-1 min-w-[160px]">
            <label htmlFor="new-role" className="block text-xs font-medium text-slate-600 mb-1">
              Custom Role Title
            </label>
            <input
              id="new-role"
              type="text"
              placeholder="e.g. Staff Backend Engineer"
              value={newRole}
              onChange={(e) => setNewRole(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
            />
          </div>
          <div className="w-36">
            <label htmlFor="new-dept" className="block text-xs font-medium text-slate-600 mb-1">
              Department
            </label>
            <select
              id="new-dept"
              value={newDept}
              onChange={(e) => {
                const dept = e.target.value as Department;
                setNewDept(dept);
                if (dept === 'Go-to-Market' && newQuota === 0) setNewQuota(5000);
                if (dept !== 'Go-to-Market' && newQuota === 5000) setNewQuota(0);
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
            >
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>
          <div className="w-16">
            <label htmlFor="new-qty" className="block text-xs font-medium text-slate-600 mb-1">
              Qty
            </label>
            <input
              id="new-qty"
              type="number"
              min={1}
              max={20}
              value={newCount}
              onChange={(e) => setNewCount(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-200 bg-white px-2 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none"
            />
          </div>
          <div className="w-26">
            <label htmlFor="new-salary" className="block text-xs font-medium text-slate-600 mb-1">
              Salary ($/yr)
            </label>
            <input
              id="new-salary"
              type="number"
              min={20000}
              step={5000}
              value={newSalary}
              onChange={(e) => setNewSalary(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-200 bg-white px-2 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none"
            />
          </div>
          <div className="w-24">
            <label htmlFor="new-quota" className="block text-xs font-medium text-slate-600 mb-1">
              Quota/mo
            </label>
            <input
              id="new-quota"
              type="number"
              min={0}
              step={500}
              value={newQuota}
              onChange={(e) => setNewQuota(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-200 bg-white px-2 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none"
            />
          </div>
          <div className="w-28">
            <label htmlFor="new-trigger-type" className="block text-xs font-medium text-slate-600 mb-1">
              Trigger By
            </label>
            <select
              id="new-trigger-type"
              value={newTriggerType}
              onChange={(e) => setNewTriggerType(e.target.value as HireTriggerType)}
              className="w-full rounded-lg border border-slate-200 bg-white px-2 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
            >
              <option value="month">Month #</option>
              <option value="mrr">MRR ($)</option>
            </select>
          </div>
          {newTriggerType === 'month' ? (
            <div className="w-22">
              <label htmlFor="new-month" className="block text-xs font-medium text-slate-600 mb-1">
                Start Mo
              </label>
              <input
                id="new-month"
                type="number"
                min={1}
                max={horizonMonths}
                value={newStartMonth}
                onChange={(e) => setNewStartMonth(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 bg-white px-2 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none"
              />
            </div>
          ) : (
            <div className="w-28">
              <label htmlFor="new-mrr-thresh" className="block text-xs font-medium text-slate-600 mb-1">
                At MRR ($)
              </label>
              <input
                id="new-mrr-thresh"
                type="number"
                min={0}
                step={5000}
                value={newMrrThreshold}
                onChange={(e) => setNewMrrThreshold(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 bg-white px-2 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none"
              />
            </div>
          )}
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add Planned Hire</span>
          </button>
        </form>
      </div>
    </div>
  );
};
