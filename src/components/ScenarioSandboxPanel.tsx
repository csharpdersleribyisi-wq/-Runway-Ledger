import React, { useMemo, useState } from 'react';
import { Layers, Plus, SlidersHorizontal, Trash2 } from 'lucide-react';
import { ModelInputs, SavedScenario } from '../types/model';
import { SCENARIO_PRESETS, runFinancialModel } from '../lib/financialModel';
import { formatCurrency } from '../lib/formatters';

interface ScenarioSandboxPanelProps {
  currentInputs: ModelInputs;
  savedScenarios: SavedScenario[];
  onLoadScenario: (inputs: ModelInputs) => void;
  onSaveSnapshot: (name: string, inputs: ModelInputs) => void;
}

export const ScenarioSandboxPanel: React.FC<ScenarioSandboxPanelProps> = ({
  currentInputs,
  savedScenarios,
  onLoadScenario,
  onSaveSnapshot,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>(['current', SCENARIO_PRESETS[0].id]);
  const [sandboxGrowthDelta, setSandboxGrowthDelta] = useState<number>(0);
  const [sandboxOpexDelta, setSandboxOpexDelta] = useState<number>(0);
  const [newBranchName, setNewBranchName] = useState<string>('Aggressive Expansion');
  const [showCreator, setShowCreator] = useState(false);

  const availableBranches = useMemo(() => {
    const list: Array<{ id: string; name: string; inputs: ModelInputs }> = [
      { id: 'current', name: `Current (${currentInputs.scenarioName})`, inputs: currentInputs },
    ];
    for (const p of SCENARIO_PRESETS) {
      if (p.id !== 'current') {
        list.push({ id: p.id, name: p.name, inputs: p.inputs });
      }
    }
    for (const s of savedScenarios) {
      list.push({ id: s.id, name: s.name, inputs: s.inputs });
    }
    return list;
  }, [currentInputs, savedScenarios]);

  const comparedResults = useMemo(() => {
    return selectedIds
      .map((id) => {
        const branch = availableBranches.find((b) => b.id === id);
        if (!branch) return null;
        const modifiedInputs: ModelInputs = {
          ...branch.inputs,
          mrrGrowthRatePct: Math.max(0, branch.inputs.mrrGrowthRatePct + sandboxGrowthDelta),
          baseMonthlyOpex: Math.max(2000, branch.inputs.baseMonthlyOpex * (1 + sandboxOpexDelta / 100)),
        };
        const summary = runFinancialModel(modifiedInputs);
        return {
          id: branch.id,
          name: branch.name,
          inputs: modifiedInputs,
          summary,
        };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null);
  }, [selectedIds, availableBranches, sandboxGrowthDelta, sandboxOpexDelta]);

  const handleToggleBranch = (id: string) => {
    if (selectedIds.includes(id)) {
      if (selectedIds.length > 1) {
        setSelectedIds(selectedIds.filter((i) => i !== id));
      }
    } else {
      if (selectedIds.length < 3) {
        setSelectedIds([...selectedIds, id]);
      }
    }
  };

  const handleSaveSandboxBranch = () => {
    const modified: ModelInputs = {
      ...currentInputs,
      scenarioName: newBranchName,
      mrrGrowthRatePct: Math.max(0, currentInputs.mrrGrowthRatePct + sandboxGrowthDelta),
      baseMonthlyOpex: Math.max(2000, currentInputs.baseMonthlyOpex * (1 + sandboxOpexDelta / 100)),
    };
    onSaveSnapshot(newBranchName, modified);
    setShowCreator(false);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Scenario Branch Comparison Matrix & Sandbox Overlay
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Compare up to 3 parallel scenario branches side-by-side with live sandbox delta sliders.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCreator((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Save Sandbox as Snapshot</span>
          </button>
        </div>
      </div>

      {showCreator && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-teal-200 bg-teal-50/70 p-3 text-xs">
          <span className="font-medium text-teal-900">Branch Name:</span>
          <input
            type="text"
            value={newBranchName}
            onChange={(e) => setNewBranchName(e.target.value)}
            className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-900 focus:border-teal-700 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleSaveSandboxBranch}
            className="rounded bg-teal-700 px-3 py-1 text-xs font-medium text-white hover:bg-teal-800 cursor-pointer"
          >
            Save Branch
          </button>
          <button
            type="button"
            onClick={() => setShowCreator(false)}
            className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Sandbox Delta Sliders */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-lg border border-slate-200 bg-slate-50/70 p-4">
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-medium">
            <span className="text-slate-700">Sandbox MRR Growth Delta</span>
            <span className="font-mono text-teal-800 tabular-nums">
              {sandboxGrowthDelta >= 0 ? '+' : ''}
              {sandboxGrowthDelta.toFixed(1)}% / mo
            </span>
          </div>
          <input
            type="range"
            min={-5}
            max={10}
            step={0.5}
            value={sandboxGrowthDelta}
            onChange={(e) => setSandboxGrowthDelta(Number(e.target.value))}
            className="w-full accent-teal-700 cursor-pointer"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-medium">
            <span className="text-slate-700">Sandbox OpEx Scaling Delta</span>
            <span className="font-mono text-teal-800 tabular-nums">
              {sandboxOpexDelta >= 0 ? '+' : ''}
              {sandboxOpexDelta.toFixed(0)}%
            </span>
          </div>
          <input
            type="range"
            min={-30}
            max={50}
            step={5}
            value={sandboxOpexDelta}
            onChange={(e) => setSandboxOpexDelta(Number(e.target.value))}
            className="w-full accent-teal-700 cursor-pointer"
          />
        </div>
      </div>

      {/* Branch Selector Pills */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="font-medium text-slate-500 mr-1">Select Branches (Max 3):</span>
        {availableBranches.map((b) => {
          const isSelected = selectedIds.includes(b.id);
          return (
            <button
              key={b.id}
              type="button"
              onClick={() => handleToggleBranch(b.id)}
              className={`rounded-lg border px-3 py-1 font-medium transition-colors cursor-pointer ${
                isSelected
                  ? 'border-teal-700 bg-teal-50 text-teal-900'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {b.name} {isSelected && '✓'}
            </button>
          );
        })}
      </div>

      {/* Comparison Matrix Table */}
      <div className="overflow-x-auto rounded-lg border border-slate-200">
        <table className="w-full border-collapse text-right text-xs font-mono tabular-nums">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 font-sans text-[11px] font-semibold text-slate-500">
              <th className="py-2.5 pl-4 pr-2 text-left">Scenario Metric</th>
              {comparedResults.map((col) => (
                <th key={col.id} className="py-2.5 px-3">
                  <div className="font-semibold text-slate-900 truncate max-w-[180px]">
                    {col.name}
                  </div>
                  <button
                    type="button"
                    onClick={() => onLoadScenario(col.inputs)}
                    className="font-sans text-[10px] font-normal text-teal-700 hover:underline cursor-pointer"
                  >
                    Load into Workspace →
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            <tr>
              <td className="py-2 pl-4 pr-2 text-left font-sans text-slate-600">Cash Runway</td>
              {comparedResults.map((col) => (
                <td key={col.id} className="py-2 px-3 font-semibold text-slate-900">
                  {col.summary.runwayMonths === null
                    ? 'Default Alive'
                    : `${col.summary.runwayMonths.toFixed(1)} mo`}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-2 pl-4 pr-2 text-left font-sans text-slate-600">Break-Even Month</td>
              {comparedResults.map((col) => (
                <td key={col.id} className="py-2 px-3 text-slate-800">
                  {col.summary.breakEvenMonthIndex !== null
                    ? `Month ${col.summary.breakEvenMonthIndex} (${col.summary.breakEvenDateLabel})`
                    : 'Not reached'}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-2 pl-4 pr-2 text-left font-sans text-slate-600">
                Month {colHorizon(comparedResults)} ARR
              </td>
              {comparedResults.map((col) => (
                <td key={col.id} className="py-2 px-3 font-semibold text-sky-700">
                  {formatCurrency(col.summary.endingArrAtHorizon, true)}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-2 pl-4 pr-2 text-left font-sans text-slate-600">
                Month {colHorizon(comparedResults)} Ending Cash
              </td>
              {comparedResults.map((col) => (
                <td
                  key={col.id}
                  className={`py-2 px-3 font-semibold ${
                    col.summary.endingCashAtHorizon <= 0 ? 'text-red-600' : 'text-slate-900'
                  }`}
                >
                  {formatCurrency(col.summary.endingCashAtHorizon, true)}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-2 pl-4 pr-2 text-left font-sans text-slate-600">Month 1 Net Burn</td>
              {comparedResults.map((col) => (
                <td key={col.id} className="py-2 px-3 text-amber-700">
                  {col.summary.month1NetBurn <= 0
                    ? `+${formatCurrency(Math.abs(col.summary.month1NetBurn), true)}/mo`
                    : `-${formatCurrency(col.summary.month1NetBurn, true)}/mo`}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-2 pl-4 pr-2 text-left font-sans text-slate-600">
                Founder Ownership
              </td>
              {comparedResults.map((col) => (
                <td key={col.id} className="py-2 px-3 text-slate-800">
                  {col.summary.endingFounderOwnershipPct.toFixed(1)}%
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};

function colHorizon(results: Array<{ summary: { months: { length: number } } }>): number {
  return results[0]?.summary.months.length || 24;
}
