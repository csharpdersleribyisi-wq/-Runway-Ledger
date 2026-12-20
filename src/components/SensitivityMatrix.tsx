import React, { useMemo, useState } from 'react';
import { ModelInputs } from '../types/model';
import { SensitivityCell, buildSensitivityMatrix } from '../lib/financialModel';
import { formatCurrency } from '../lib/formatters';

interface SensitivityMatrixProps {
  inputs: ModelInputs;
  onApplyGrowthAndChurn: (growthPct: number, churnPct: number) => void;
}

type StepPreset = 'fine' | 'standard' | 'stress';
type CellMetricMode = 'runway' | 'breakeven';

const STEP_CONFIG: Record<
  StepPreset,
  { label: string; growthStep: number; churnStep: number }
> = {
  fine: { label: 'Fine (±1% / ±0.5%)', growthStep: 1.0, churnStep: 0.5 },
  standard: { label: 'Standard (±2.5% / ±1%)', growthStep: 2.5, churnStep: 1.0 },
  stress: { label: 'Stress (±5% / ±2.5%)', growthStep: 5.0, churnStep: 2.5 },
};

export const SensitivityMatrix: React.FC<SensitivityMatrixProps> = ({
  inputs,
  onApplyGrowthAndChurn,
}) => {
  const [stepPreset, setStepPreset] = useState<StepPreset>('standard');
  const [metricMode, setMetricMode] = useState<CellMetricMode>('runway');
  const [hoveredCell, setHoveredCell] = useState<SensitivityCell | null>(null);

  const cfg = STEP_CONFIG[stepPreset];

  const matrix = useMemo(
    () => buildSensitivityMatrix(inputs, cfg.growthStep, cfg.churnStep),
    [inputs, cfg.growthStep, cfg.churnStep]
  );

  const currentGrowth = Number(inputs.mrrGrowthRatePct.toFixed(2));
  const currentChurn = Number(inputs.monthlyChurnPct.toFixed(2));

  return (
    <section
      aria-label="Churn rate vs MRR growth rate sensitivity matrix"
      className="bg-white border border-slate-200 rounded-xl p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Churn Rate vs. MRR Growth Rate Sensitivity Matrix
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Test how monthly churn and organic MRR growth shift your zero-cash runway and
            break-even date. Click any cell to apply those rates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Step Granularity Switch */}
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(['fine', 'standard', 'stress'] as const).map((presetKey) => (
              <button
                key={presetKey}
                type="button"
                onClick={() => setStepPreset(presetKey)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  stepPreset === presetKey
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {STEP_CONFIG[presetKey].label}
              </button>
            ))}
          </div>

          {/* Primary Metric Switch */}
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setMetricMode('runway')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                metricMode === 'runway'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Zero-Cash Runway
            </button>
            <button
              type="button"
              onClick={() => setMetricMode('breakeven')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                metricMode === 'breakeven'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Break-Even & ARR
            </button>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table
          className="w-full border-collapse text-center text-xs font-mono tabular-nums"
          onMouseLeave={() => setHoveredCell(null)}
        >
          <thead>
            <tr>
              <th className="p-2.5 text-left font-sans text-slate-500 border-b border-slate-200 min-w-[130px]">
                Churn \ MRR Growth
              </th>
              {matrix.growthAxis.map((gVal) => {
                const isNow = Math.abs(gVal - currentGrowth) < 0.001;
                return (
                  <th
                    key={gVal}
                    className={`p-2.5 border-b border-slate-200 font-semibold whitespace-nowrap ${
                      isNow ? 'text-teal-800 bg-teal-50/60' : 'text-slate-700'
                    }`}
                  >
                    {gVal}%{isNow ? ' (Now)' : ''}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {matrix.grid.map((row, rIdx) => {
              const cVal = matrix.churnAxis[rIdx];
              const isRowNow = Math.abs(cVal - currentChurn) < 0.001;
              return (
                <tr key={cVal} className="border-b border-slate-100 last:border-b-0">
                  <td
                    className={`p-2.5 text-left font-semibold whitespace-nowrap ${
                      isRowNow ? 'text-teal-800 bg-teal-50/60' : 'text-slate-700'
                    }`}
                  >
                    {cVal}%{isRowNow ? ' (Now)' : ''}
                  </td>
                  {row.map((cell, cIdx) => {
                    const isAlive = cell.runwayMonths === null;
                    const isDanger =
                      cell.runwayMonths !== null && cell.runwayMonths < 12;
                    const isWarn =
                      cell.runwayMonths !== null &&
                      cell.runwayMonths >= 12 &&
                      cell.runwayMonths < 18;
                    const isLongRunway =
                      cell.runwayMonths !== null && cell.runwayMonths >= 18;

                    let cellTone = 'bg-slate-50 text-slate-800 hover:bg-slate-100';
                    if (isAlive) {
                      cellTone = 'bg-green-50/80 text-green-900 hover:bg-green-100/80';
                    } else if (isDanger) {
                      cellTone = 'bg-red-50/85 text-red-900 hover:bg-red-100/85';
                    } else if (isWarn) {
                      cellTone = 'bg-amber-50/85 text-amber-900 hover:bg-amber-100/85';
                    } else if (isLongRunway) {
                      cellTone = 'bg-sky-50/75 text-sky-900 hover:bg-sky-100/75';
                    }

                    return (
                      <td key={cIdx} className="p-1">
                        <button
                          type="button"
                          onMouseEnter={() => setHoveredCell(cell)}
                          onFocus={() => setHoveredCell(cell)}
                          onClick={() =>
                            onApplyGrowthAndChurn(cell.growthPct, cell.churnPct)
                          }
                          className={`w-full rounded-md px-2 py-2.5 transition-colors cursor-pointer ${cellTone} ${
                            cell.isCurrent
                              ? 'ring-2 ring-teal-700 ring-offset-1 font-semibold'
                              : ''
                          }`}
                        >
                          {metricMode === 'runway' ? (
                            <>
                              <div className="text-xs font-semibold">
                                {cell.runwayMonths === null
                                  ? 'Default Alive'
                                  : `${cell.runwayMonths.toFixed(1)} mo`}
                              </div>
                              <div className="text-[10px] opacity-80 mt-0.5">
                                {cell.zeroCashDateLabel
                                  ? `Zero ${cell.zeroCashDateLabel}`
                                  : `Min ${formatCurrency(cell.lowestCash, true)}`}
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="text-xs font-semibold">
                                {cell.breakEvenMonthIndex !== null
                                  ? `BE: M${cell.breakEvenMonthIndex}`
                                  : 'No BE'}
                              </div>
                              <div className="text-[10px] opacity-80 mt-0.5">
                                {formatCurrency(cell.endingArrAtHorizon, true)} ARR
                              </div>
                            </>
                          )}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Live Legend & Hovered Cell Readout */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-3 text-xs text-slate-600">
        {hoveredCell ? (
          <div className="font-mono tabular-nums text-slate-800">
            <span className="font-sans font-medium text-slate-500 mr-1.5">Preview:</span>
            <span>
              {hoveredCell.growthPct}% growth · {hoveredCell.churnPct}% churn →{' '}
            </span>
            <span className="font-semibold">
              {hoveredCell.runwayMonths === null
                ? `Default Alive (Min cash ${formatCurrency(hoveredCell.lowestCash, true)})`
                : `Zero cash in ${hoveredCell.runwayMonths.toFixed(1)} mo (${hoveredCell.zeroCashDateLabel})`}
            </span>
            <span className="text-slate-500">
              {' '}
              ·{' '}
              {hoveredCell.breakEvenMonthIndex !== null
                ? `Break-even M${hoveredCell.breakEvenMonthIndex} (${hoveredCell.breakEvenDateLabel})`
                : 'No break-even in 120 mo'}{' '}
              · M{inputs.horizonMonths} ARR {formatCurrency(hoveredCell.endingArrAtHorizon, true)}
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-red-200 inline-block" />
              &lt; 12 mo critical
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-amber-200 inline-block" />
              12–18 mo caution
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-sky-200 inline-block" />
              18+ mo runway
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-green-200 inline-block" />
              Default Alive
            </span>
          </div>
        )}
        <span className="text-[11px] text-slate-400">
          Hover cell for full forecast · Click to apply
        </span>
      </div>
    </section>
  );
};
