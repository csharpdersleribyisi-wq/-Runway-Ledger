import React, { useMemo, useState } from 'react';
import { CohortCurvePoint, MonteCarloMonthBand, MonthlyProjection } from '../types/model';
import { CashWaterfallStep } from '../lib/financialModel';
import { formatCurrency, formatSignedCurrency } from '../lib/formatters';

function getNiceTicks(minVal: number, maxVal: number, count = 5): {
  min: number;
  max: number;
  ticks: number[];
} {
  const safeMin = Math.min(minVal, 0);
  const safeMax = Math.max(maxVal, 1000);
  const rawRange = safeMax - safeMin || 1000;
  const roughStep = rawRange / Math.max(1, count - 1);
  const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const normalized = roughStep / magnitude;
  let stepMultiplier = 1;
  if (normalized > 5) stepMultiplier = 10;
  else if (normalized > 2) stepMultiplier = 5;
  else if (normalized > 1) stepMultiplier = 2;
  const step = stepMultiplier * magnitude;

  const niceMin = Math.floor(safeMin / step) * step;
  const niceMax = Math.ceil(safeMax / step) * step;
  const ticks: number[] = [];
  for (let v = niceMin; v <= niceMax + step * 0.001; v += step) {
    ticks.push(Math.round(v));
  }
  return { min: niceMin, max: niceMax, ticks };
}

interface CashRunwayChartProps {
  months: MonthlyProjection[];
  startingCash: number;
  zeroCashMonthIndex: number | null;
  breakEvenMonthIndex: number | null;
  compareMonths?: MonthlyProjection[] | null;
  compareLabel?: string;
}

export const CashRunwayChart: React.FC<CashRunwayChartProps> = ({
  months,
  startingCash,
  zeroCashMonthIndex,
  breakEvenMonthIndex,
  compareMonths,
  compareLabel,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 840;
  const height = 310;
  const pad = { top: 28, right: 24, bottom: 40, left: 68 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const hasAnyActuals = useMemo(
    () => months.some((m) => m.isActual || m.hasOverride),
    [months]
  );

  const {
    minVal,
    ticks,
    yFor,
    xFor,
    areaPath,
    linePath,
    actualSegmentPath,
    planBaselinePath,
    comparePath,
  } = useMemo(() => {
    const cashValues = [startingCash, ...months.map((m) => m.endingCash)];
    if (hasAnyActuals) {
      for (const m of months) {
        cashValues.push(m.baselineEndingCash);
      }
    }
    if (compareMonths) {
      for (const cm of compareMonths) {
        cashValues.push(cm.endingCash);
      }
    }
    const rawMin = Math.min(0, ...cashValues);
    const rawMax = Math.max(startingCash, ...cashValues, 50000);
    const scale = getNiceTicks(rawMin, rawMax, 5);

    const yFn = (val: number) => {
      const ratio = (val - scale.min) / (scale.max - scale.min || 1);
      return pad.top + plotH - ratio * plotH;
    };

    const xFn = (idx: number) => {
      if (months.length <= 1) return pad.left;
      return pad.left + (idx / (months.length - 1)) * plotW;
    };

    const pts = months.map((m, i) => ({ x: xFn(i), y: yFn(m.endingCash), m }));
    const line = pts
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    const zeroY = yFn(0);
    const area =
      pts.length > 0
        ? `${line} L ${pts[pts.length - 1].x.toFixed(1)} ${zeroY.toFixed(1)} L ${pts[0].x.toFixed(1)} ${zeroY.toFixed(1)} Z`
        : '';

    // Highlight contiguous actuals/override path up to last actual month
    let lastActualIdx = -1;
    pts.forEach((p, i) => {
      if (p.m.isActual || p.m.hasOverride) {
        lastActualIdx = i;
      }
    });
    const actualPts = lastActualIdx >= 0 ? pts.slice(0, lastActualIdx + 1) : [];
    const actualPath =
      actualPts.length > 1
        ? actualPts
            .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
            .join(' ')
        : '';

    let baselinePlan = '';
    if (hasAnyActuals && !compareMonths) {
      const bPts = months.map((m, i) => ({ x: xFn(i), y: yFn(m.baselineEndingCash) }));
      baselinePlan = bPts
        .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
        .join(' ');
    }

    let comp = '';
    if (compareMonths && compareMonths.length > 0) {
      const cPts = compareMonths.slice(0, months.length).map((m, i) => ({
        x: xFn(i),
        y: yFn(m.endingCash),
      }));
      comp = cPts
        .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
        .join(' ');
    }

    return {
      minVal: scale.min,
      ticks: scale.ticks,
      yFor: yFn,
      xFor: xFn,
      areaPath: area,
      linePath: line,
      actualSegmentPath: actualPath,
      planBaselinePath: baselinePlan,
      comparePath: comp,
    };
  }, [months, startingCash, compareMonths, hasAnyActuals, plotH, plotW, pad.left, pad.top]);

  const zeroY = yFor(0);
  const hovered = hoverIdx !== null ? months[hoverIdx] : null;
  const hoveredCompare =
    hoverIdx !== null && compareMonths && compareMonths[hoverIdx] ? compareMonths[hoverIdx] : null;

  const breakEvenInHorizon =
    breakEvenMonthIndex !== null && breakEvenMonthIndex <= months.length ? breakEvenMonthIndex : null;
  const zeroCashInHorizon =
    zeroCashMonthIndex !== null && zeroCashMonthIndex <= months.length ? zeroCashMonthIndex : null;

  const xTickStep = months.length <= 24 ? 3 : months.length <= 48 ? 6 : 12;

  return (
    <div className="relative w-full select-none">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Cash balance and runway trajectory chart"
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id="cashAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0f766e" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#0f766e" stopOpacity="0.01" />
          </linearGradient>
          <clipPath id="plotAreaClip">
            <rect x={pad.left} y={pad.top} width={plotW} height={plotH} />
          </clipPath>
        </defs>

        {/* Danger Zone below $0 */}
        {minVal < 0 && (
          <rect
            x={pad.left}
            y={zeroY}
            width={plotW}
            height={Math.max(0, pad.top + plotH - zeroY)}
            fill="#fef2f2"
          />
        )}

        {/* Horizontal gridlines & Y ticks */}
        {ticks.map((tick) => {
          const y = yFor(tick);
          const isZero = tick === 0;
          return (
            <g key={tick}>
              <line
                x1={pad.left}
                x2={pad.left + plotW}
                y1={y}
                y2={y}
                stroke={isZero ? '#dc2626' : '#e2e8f0'}
                strokeWidth={isZero ? 1.25 : 1}
                strokeDasharray={isZero ? '4 4' : undefined}
              />
              <text
                x={pad.left - 10}
                y={y + 4}
                textAnchor="end"
                className={`text-[11px] font-mono tabular-nums ${
                  isZero ? 'fill-red-600 font-semibold' : 'fill-slate-500'
                }`}
              >
                {formatCurrency(tick, true)}
              </text>
            </g>
          );
        })}

        {/* Area & Main Cash Curves */}
        <g clipPath="url(#plotAreaClip)">
          <path d={areaPath} fill="url(#cashAreaGrad)" />
          {planBaselinePath && (
            <path
              d={planBaselinePath}
              fill="none"
              stroke="#94a3b8"
              strokeWidth="1.75"
              strokeDasharray="4 4"
            />
          )}
          {comparePath && (
            <path
              d={comparePath}
              fill="none"
              stroke="#94a3b8"
              strokeWidth="2"
              strokeDasharray="5 4"
            />
          )}
          <path
            d={linePath}
            fill="none"
            stroke="#0f766e"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {actualSegmentPath && (
            <path
              d={actualSegmentPath}
              fill="none"
              stroke="#0f172a"
              strokeWidth="3"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )}
        </g>

        {/* Actuals / Override verified dots */}
        {months.map((m, i) =>
          m.isActual || m.hasOverride ? (
            <circle
              key={`act-${m.monthIndex}`}
              cx={xFor(i)}
              cy={yFor(m.endingCash)}
              r={3.5}
              fill="#0f172a"
              stroke="#ffffff"
              strokeWidth={1.5}
            />
          ) : null
        )}

        {/* Cash Event markers (Raises, Inflows, Outflows) */}
        {months.map((m, i) =>
          m.capitalInjection !== 0 ? (
            <g key={`evt-${m.monthIndex}`}>
              <circle
                cx={xFor(i)}
                cy={yFor(m.endingCash)}
                r={5}
                fill={m.capitalInjection > 0 ? '#0284c7' : '#d97706'}
                stroke="#ffffff"
                strokeWidth={2}
              />
              <text
                x={Math.min(Math.max(pad.left + 32, xFor(i)), pad.left + plotW - 42)}
                y={
                  m.capitalInjection > 0
                    ? Math.max(pad.top + 14, yFor(m.endingCash) - 10)
                    : Math.min(pad.top + plotH - 8, yFor(m.endingCash) + 16)
                }
                textAnchor="middle"
                className={`text-[10px] font-mono font-semibold ${
                  m.capitalInjection > 0 ? 'fill-sky-700' : 'fill-amber-700'
                }`}
              >
                {formatSignedCurrency(m.capitalInjection, true)}
              </text>
            </g>
          ) : null
        )}

        {/* Break-Even Vertical Marker */}
        {breakEvenInHorizon !== null && (
          <g>
            <line
              x1={xFor(breakEvenInHorizon - 1)}
              x2={xFor(breakEvenInHorizon - 1)}
              y1={pad.top}
              y2={pad.top + plotH}
              stroke="#16a34a"
              strokeWidth={1.5}
              strokeDasharray="4 3"
            />
            <g
              transform={`translate(${Math.min(
                Math.max(pad.left + 58, xFor(breakEvenInHorizon - 1)),
                pad.left + plotW - 58
              )}, ${pad.top - 10})`}
            >
              <rect x={-56} y={-12} width={112} height={18} rx={4} fill="#dcfce7" />
              <text
                x={0}
                y={0}
                textAnchor="middle"
                className="text-[10px] font-mono font-semibold fill-green-800"
              >
                Break-even M{breakEvenInHorizon}
              </text>
            </g>
          </g>
        )}

        {/* Zero-Cash Vertical Marker */}
        {zeroCashInHorizon !== null && (
          <g>
            <line
              x1={xFor(zeroCashInHorizon - 1)}
              x2={xFor(zeroCashInHorizon - 1)}
              y1={pad.top}
              y2={pad.top + plotH}
              stroke="#dc2626"
              strokeWidth={1.5}
              strokeDasharray="4 3"
            />
            <circle
              cx={xFor(zeroCashInHorizon - 1)}
              cy={zeroY}
              r={4.5}
              fill="#dc2626"
              stroke="#ffffff"
              strokeWidth={1.5}
            />
            <g
              transform={`translate(${Math.min(
                Math.max(pad.left + 56, xFor(zeroCashInHorizon - 1)),
                pad.left + plotW - 56
              )}, ${pad.top + 14})`}
            >
              <rect x={-54} y={-11} width={108} height={18} rx={4} fill="#fee2e2" />
              <text
                x={0}
                y={1}
                textAnchor="middle"
                className="text-[10px] font-mono font-semibold fill-red-800"
              >
                Zero Cash M{zeroCashInHorizon}
              </text>
            </g>
          </g>
        )}

        {/* X Axis Labels */}
        {months.map((m, i) => {
          const isFirst = i === 0;
          const isLast = i === months.length - 1;
          const isStep = (i + 1) % xTickStep === 0;
          if (!isFirst && !isLast && !isStep) return null;
          return (
            <text
              key={m.monthIndex}
              x={xFor(i)}
              y={height - 12}
              textAnchor={isFirst ? 'start' : isLast ? 'end' : 'middle'}
              className="text-[11px] font-mono fill-slate-500 tabular-nums"
            >
              {m.shortDateLabel}
            </text>
          );
        })}

        {/* Hover Crosshair */}
        {hoverIdx !== null && hovered && (
          <g>
            <line
              x1={xFor(hoverIdx)}
              x2={xFor(hoverIdx)}
              y1={pad.top}
              y2={pad.top + plotH}
              stroke="#475569"
              strokeWidth={1}
              strokeDasharray="2 2"
            />
            {hoveredCompare && (
              <circle
                cx={xFor(hoverIdx)}
                cy={yFor(hoveredCompare.endingCash)}
                r={4}
                fill="#94a3b8"
                stroke="#ffffff"
                strokeWidth={1.5}
              />
            )}
            <circle
              cx={xFor(hoverIdx)}
              cy={yFor(hovered.endingCash)}
              r={5}
              fill={
                hovered.endingCash <= 0
                  ? '#dc2626'
                  : hovered.isActual || hovered.hasOverride
                  ? '#0f172a'
                  : '#0f766e'
              }
              stroke="#ffffff"
              strokeWidth={2}
            />
          </g>
        )}

        {/* Invisible hover hit columns */}
        {months.map((m, i) => {
          const colW = plotW / months.length;
          return (
            <rect
              key={`hit-${m.monthIndex}`}
              x={xFor(i) - colW / 2}
              y={pad.top}
              width={colW}
              height={plotH}
              fill="transparent"
              onMouseEnter={() => setHoverIdx(i)}
            />
          );
        })}
      </svg>

      {/* Floating Tooltip */}
      {hoverIdx !== null && hovered && (
        <div
          className="pointer-events-none absolute top-2 z-10 w-60 rounded-lg border border-slate-200 bg-white/95 p-3 shadow-sm backdrop-blur-xs text-xs"
          style={{
            left: hoverIdx > months.length * 0.65 ? undefined : '80px',
            right: hoverIdx > months.length * 0.65 ? '28px' : undefined,
          }}
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-1.5 mb-2">
            <span className="font-semibold text-slate-900">
              M{hovered.monthIndex} · {hovered.dateLabel}
            </span>
            <span className="font-mono text-[11px] text-slate-500">
              {hovered.isActual ? 'Actual' : hovered.hasOverride ? 'Edited' : 'Forecast'} ·{' '}
              {hovered.activeHeadcount} HC
            </span>
          </div>
          <div className="space-y-1 font-mono tabular-nums">
            <div className="flex justify-between">
              <span className="font-sans text-slate-500">Ending Cash</span>
              <span
                className={`font-semibold ${
                  hovered.endingCash <= 0 ? 'text-red-600' : 'text-slate-900'
                }`}
              >
                {formatCurrency(hovered.endingCash)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="font-sans text-slate-500">Net Burn</span>
              <span
                className={hovered.netBurn <= 0 ? 'text-green-600 font-medium' : 'text-amber-700'}
              >
                {hovered.netBurn <= 0
                  ? `+${formatCurrency(Math.abs(hovered.netBurn))}/mo`
                  : `-${formatCurrency(hovered.netBurn)}/mo`}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="font-sans text-slate-500">Ending MRR</span>
              <span className="text-slate-900">{formatCurrency(hovered.endingMrr)}</span>
            </div>
            {Math.abs(hovered.workingCapitalBoost) >= 1 && (
              <div className="flex justify-between">
                <span className="font-sans text-slate-500">Cash Collected</span>
                <span className={hovered.workingCapitalBoost > 0 ? 'text-teal-700' : 'text-amber-700'}>
                  {formatCurrency(hovered.cashCollected)}
                </span>
              </div>
            )}
            {hovered.capitalInjection !== 0 && (
              <div className="flex justify-between">
                <span className="font-sans text-slate-500">Cash Events</span>
                <span
                  className={
                    hovered.capitalInjection > 0 ? 'text-sky-700 font-medium' : 'text-amber-700'
                  }
                >
                  {formatSignedCurrency(hovered.capitalInjection)}
                </span>
              </div>
            )}
            {hoveredCompare && (
              <div className="flex justify-between border-t border-slate-100 pt-1 mt-1 text-slate-500">
                <span className="font-sans truncate max-w-[110px]">
                  {compareLabel || 'Baseline'}
                </span>
                <span>{formatCurrency(hoveredCompare.endingCash)}</span>
              </div>
            )}
            {!hoveredCompare && hasAnyActuals && (
              <div className="flex justify-between border-t border-slate-100 pt-1 mt-1 text-slate-500">
                <span className="font-sans">Formula Plan</span>
                <span>{formatCurrency(hovered.baselineEndingCash)}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

interface BurnAndRevenueChartProps {
  months: MonthlyProjection[];
  mode: 'breakdown' | 'net-burn';
}

export const BurnAndRevenueChart: React.FC<BurnAndRevenueChartProps> = ({ months, mode }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 840;
  const height = 270;
  const pad = { top: 24, right: 24, bottom: 38, left: 68 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const { ticks, yFor, xFor, barWidth, grossProfitLine, netBurnLine } = useMemo(() => {
    const values: number[] = [0];
    for (const m of months) {
      if (mode === 'breakdown') {
        values.push(m.totalOpex, m.grossProfit);
      } else {
        values.push(m.netBurn);
      }
    }
    const rawMin = Math.min(0, ...values);
    const rawMax = Math.max(10000, ...values);
    const scale = getNiceTicks(rawMin, rawMax, 5);

    const yFn = (val: number) => {
      const ratio = (val - scale.min) / (scale.max - scale.min || 1);
      return pad.top + plotH - ratio * plotH;
    };

    const stepW = plotW / Math.max(1, months.length);
    const bw = Math.max(4, Math.min(20, stepW * 0.62));
    const xFn = (idx: number) => pad.left + idx * stepW + stepW / 2;

    const gpLine = months
      .map((m, i) => `${i === 0 ? 'M' : 'L'} ${xFn(i).toFixed(1)} ${yFn(m.grossProfit).toFixed(1)}`)
      .join(' ');

    const nbLine = months
      .map((m, i) => `${i === 0 ? 'M' : 'L'} ${xFn(i).toFixed(1)} ${yFn(m.netBurn).toFixed(1)}`)
      .join(' ');

    return {
      ticks: scale.ticks,
      yFor: yFn,
      xFor: xFn,
      barWidth: bw,
      grossProfitLine: gpLine,
      netBurnLine: nbLine,
    };
  }, [months, mode, plotH, plotW, pad.left, pad.top]);

  const zeroY = yFor(0);
  const hovered = hoverIdx !== null ? months[hoverIdx] : null;
  const xTickStep = months.length <= 24 ? 3 : months.length <= 48 ? 6 : 12;

  return (
    <div className="relative w-full select-none">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Burn rate and gross profit chart"
        onMouseLeave={() => setHoverIdx(null)}
      >
        {ticks.map((tick) => {
          const y = yFor(tick);
          const isZero = tick === 0;
          return (
            <g key={tick}>
              <line
                x1={pad.left}
                x2={pad.left + plotW}
                y1={y}
                y2={y}
                stroke={isZero ? '#94a3b8' : '#e2e8f0'}
                strokeWidth={isZero ? 1.25 : 1}
              />
              <text
                x={pad.left - 10}
                y={y + 4}
                textAnchor="end"
                className="text-[11px] font-mono tabular-nums fill-slate-500"
              >
                {formatCurrency(tick, true)}
              </text>
            </g>
          );
        })}

        {mode === 'breakdown' ? (
          <>
            {months.map((m, i) => {
              const cx = xFor(i);
              const yTotal = yFor(m.totalOpex);
              const yPayrollTop = yFor(Math.min(m.payrollCost, m.totalOpex));
              const payrollH = Math.max(0, zeroY - yPayrollTop);
              const nonPayrollH = Math.max(0, yPayrollTop - yTotal);
              const isHovered = hoverIdx === i;

              return (
                <g key={m.monthIndex} opacity={hoverIdx === null || isHovered ? 1 : 0.6}>
                  <rect
                    x={cx - barWidth / 2}
                    y={yPayrollTop}
                    width={barWidth}
                    height={payrollH}
                    fill="#334155"
                    rx={1.5}
                  />
                  <rect
                    x={cx - barWidth / 2}
                    y={yTotal}
                    width={barWidth}
                    height={nonPayrollH}
                    fill="#cbd5e1"
                    rx={1.5}
                  />
                </g>
              );
            })}

            <path
              d={grossProfitLine}
              fill="none"
              stroke="#0f766e"
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </>
        ) : (
          <>
            {months.map((m, i) => {
              const cx = xFor(i);
              const yVal = yFor(m.netBurn);
              const isProfit = m.netBurn <= 0;
              const top = isProfit ? zeroY : yVal;
              const h = Math.max(2, Math.abs(yVal - zeroY));
              const isHovered = hoverIdx === i;

              return (
                <rect
                  key={m.monthIndex}
                  x={cx - barWidth / 2}
                  y={top}
                  width={barWidth}
                  height={h}
                  rx={1.5}
                  fill={isProfit ? '#16a34a' : '#d97706'}
                  opacity={hoverIdx === null || isHovered ? 0.85 : 0.45}
                />
              );
            })}
            <path
              d={netBurnLine}
              fill="none"
              stroke="#0f172a"
              strokeWidth="1.75"
              strokeDasharray="3 3"
            />
          </>
        )}

        {months.map((m, i) => {
          const isFirst = i === 0;
          const isLast = i === months.length - 1;
          const isStep = (i + 1) % xTickStep === 0;
          if (!isFirst && !isLast && !isStep) return null;
          return (
            <text
              key={m.monthIndex}
              x={xFor(i)}
              y={height - 10}
              textAnchor={isFirst ? 'start' : isLast ? 'end' : 'middle'}
              className="text-[11px] font-mono fill-slate-500 tabular-nums"
            >
              {m.shortDateLabel}
            </text>
          );
        })}

        {months.map((m, i) => {
          const stepW = plotW / months.length;
          return (
            <rect
              key={`hit-burn-${m.monthIndex}`}
              x={xFor(i) - stepW / 2}
              y={pad.top}
              width={stepW}
              height={plotH}
              fill="transparent"
              onMouseEnter={() => setHoverIdx(i)}
            />
          );
        })}
      </svg>

      {hoverIdx !== null && hovered && (
        <div
          className="pointer-events-none absolute top-2 z-10 w-64 rounded-lg border border-slate-200 bg-white/95 p-3 shadow-sm backdrop-blur-xs text-xs"
          style={{
            left: hoverIdx > months.length * 0.65 ? undefined : '80px',
            right: hoverIdx > months.length * 0.65 ? '28px' : undefined,
          }}
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-1.5 mb-2">
            <span className="font-semibold text-slate-900">
              M{hovered.monthIndex} · {hovered.dateLabel}
            </span>
            <span className="font-mono text-slate-500">{hovered.activeHeadcount} HC</span>
          </div>
          <div className="space-y-1 font-mono tabular-nums">
            <div className="flex justify-between">
              <span className="font-sans text-slate-500">Gross Profit</span>
              <span className="text-teal-700 font-medium">{formatCurrency(hovered.grossProfit)}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-sans text-slate-500">Payroll (Loaded)</span>
              <span className="text-slate-900">{formatCurrency(hovered.payrollCost)}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-sans text-slate-500">Fixed + Var OpEx</span>
              <span className="text-slate-600">
                {formatCurrency(hovered.fixedOpex + hovered.variableOpex)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="font-sans text-slate-500">Marketing S&M</span>
              <span className="text-slate-600">{formatCurrency(hovered.marketingSpend)}</span>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-1 mt-1">
              <span className="font-sans font-medium text-slate-700">
                {hovered.netBurn <= 0 ? 'Net Cash Surplus' : 'Monthly Net Burn'}
              </span>
              <span
                className={`font-semibold ${
                  hovered.netBurn <= 0 ? 'text-green-600' : 'text-amber-700'
                }`}
              >
                {hovered.netBurn <= 0
                  ? `+${formatCurrency(Math.abs(hovered.netBurn))}`
                  : formatCurrency(hovered.netBurn)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface MrrAndHeadcountChartProps {
  months: MonthlyProjection[];
}

export const MrrAndHeadcountChart: React.FC<MrrAndHeadcountChartProps> = ({ months }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 840;
  const height = 250;
  const pad = { top: 24, right: 48, bottom: 36, left: 68 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const { ticks, yForMrr, yForHc, xFor, mrrAreaPath, mrrLinePath, hcStepPath, hcMax } = useMemo(() => {
    const maxMrr = Math.max(10000, ...months.map((m) => m.endingMrr));
    const scale = getNiceTicks(0, maxMrr, 5);
    const maxTeam = Math.max(5, ...months.map((m) => m.activeHeadcount));
    const roundedTeamMax = Math.ceil(maxTeam / 5) * 5;

    const yMrr = (v: number) => {
      const ratio = (v - scale.min) / (scale.max - scale.min || 1);
      return pad.top + plotH - ratio * plotH;
    };

    const yHc = (v: number) => {
      const ratio = v / (roundedTeamMax || 1);
      return pad.top + plotH - ratio * plotH;
    };

    const xFn = (idx: number) => {
      if (months.length <= 1) return pad.left;
      return pad.left + (idx / (months.length - 1)) * plotW;
    };

    const mPts = months.map((m, i) => ({ x: xFn(i), y: yMrr(m.endingMrr) }));
    const mLine = mPts
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    const baseY = yMrr(0);
    const mArea =
      mPts.length > 0
        ? `${mLine} L ${mPts[mPts.length - 1].x.toFixed(1)} ${baseY.toFixed(1)} L ${mPts[0].x.toFixed(1)} ${baseY.toFixed(1)} Z`
        : '';

    const hcPathParts: string[] = [];
    months.forEach((m, i) => {
      const x = xFn(i);
      const y = yHc(m.activeHeadcount);
      if (i === 0) {
        hcPathParts.push(`M ${x.toFixed(1)} ${y.toFixed(1)}`);
      } else {
        const prevY = yHc(months[i - 1].activeHeadcount);
        hcPathParts.push(`L ${x.toFixed(1)} ${prevY.toFixed(1)} L ${x.toFixed(1)} ${y.toFixed(1)}`);
      }
    });

    return {
      ticks: scale.ticks,
      yForMrr: yMrr,
      yForHc: yHc,
      xFor: xFn,
      mrrAreaPath: mArea,
      mrrLinePath: mLine,
      hcStepPath: hcPathParts.join(' '),
      hcMax: roundedTeamMax,
    };
  }, [months, plotH, plotW, pad.left, pad.top]);

  const hovered = hoverIdx !== null ? months[hoverIdx] : null;
  const xTickStep = months.length <= 24 ? 3 : months.length <= 48 ? 6 : 12;

  return (
    <div className="relative w-full select-none">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="MRR growth and team headcount ramp chart"
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id="mrrAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0284c7" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#0284c7" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {ticks.map((tick) => {
          const y = yForMrr(tick);
          return (
            <g key={tick}>
              <line x1={pad.left} x2={pad.left + plotW} y1={y} y2={y} stroke="#e2e8f0" strokeWidth={1} />
              <text
                x={pad.left - 10}
                y={y + 4}
                textAnchor="end"
                className="text-[11px] font-mono tabular-nums fill-slate-500"
              >
                {formatCurrency(tick, true)}
              </text>
            </g>
          );
        })}

        {[0, Math.round(hcMax / 2), hcMax].map((hc) => (
          <text
            key={hc}
            x={pad.left + plotW + 10}
            y={yForHc(hc) + 4}
            textAnchor="start"
            className="text-[11px] font-mono tabular-nums fill-slate-400"
          >
            {hc} HC
          </text>
        ))}

        <path d={mrrAreaPath} fill="url(#mrrAreaGrad)" />
        <path
          d={mrrLinePath}
          fill="none"
          stroke="#0284c7"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path d={hcStepPath} fill="none" stroke="#475569" strokeWidth="1.75" strokeDasharray="4 3" />

        {months.map((m, i) => {
          const isFirst = i === 0;
          const isLast = i === months.length - 1;
          const isStep = (i + 1) % xTickStep === 0;
          if (!isFirst && !isLast && !isStep) return null;
          return (
            <text
              key={m.monthIndex}
              x={xFor(i)}
              y={height - 10}
              textAnchor={isFirst ? 'start' : isLast ? 'end' : 'middle'}
              className="text-[11px] font-mono fill-slate-500 tabular-nums"
            >
              {m.shortDateLabel}
            </text>
          );
        })}

        {hoverIdx !== null && hovered && (
          <g>
            <line
              x1={xFor(hoverIdx)}
              x2={xFor(hoverIdx)}
              y1={pad.top}
              y2={pad.top + plotH}
              stroke="#475569"
              strokeWidth={1}
              strokeDasharray="2 2"
            />
            <circle
              cx={xFor(hoverIdx)}
              cy={yForMrr(hovered.endingMrr)}
              r={4.5}
              fill="#0284c7"
              stroke="#ffffff"
              strokeWidth={2}
            />
            <circle
              cx={xFor(hoverIdx)}
              cy={yForHc(hovered.activeHeadcount)}
              r={4}
              fill="#475569"
              stroke="#ffffff"
              strokeWidth={1.5}
            />
          </g>
        )}

        {months.map((m, i) => {
          const colW = plotW / months.length;
          return (
            <rect
              key={`hit-mrr-${m.monthIndex}`}
              x={xFor(i) - colW / 2}
              y={pad.top}
              width={colW}
              height={plotH}
              fill="transparent"
              onMouseEnter={() => setHoverIdx(i)}
            />
          );
        })}
      </svg>

      {hoverIdx !== null && hovered && (
        <div
          className="pointer-events-none absolute top-2 z-10 w-64 rounded-lg border border-slate-200 bg-white/95 p-3 shadow-sm backdrop-blur-xs text-xs"
          style={{
            left: hoverIdx > months.length * 0.65 ? undefined : '80px',
            right: hoverIdx > months.length * 0.65 ? '56px' : undefined,
          }}
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-1.5 mb-2">
            <span className="font-semibold text-slate-900">
              M{hovered.monthIndex} · {hovered.dateLabel}
            </span>
            <span className="font-mono text-slate-500">{hovered.activeHeadcount} people</span>
          </div>
          <div className="space-y-1 font-mono tabular-nums">
            <div className="flex justify-between">
              <span className="font-sans text-slate-500">Ending MRR</span>
              <span className="font-semibold text-sky-700">{formatCurrency(hovered.endingMrr)}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-sans text-slate-500">Organic New MRR</span>
              <span className="text-slate-700">+{formatCurrency(hovered.organicNewMrr)}</span>
            </div>
            {(hovered.gtmPaidNewMrr > 0 || hovered.gtmHireNewMrr > 0) && (
              <div className="flex justify-between">
                <span className="font-sans text-slate-500">GTM Spend & Rep MRR</span>
                <span className="text-teal-700">
                  +{formatCurrency(hovered.gtmPaidNewMrr + hovered.gtmHireNewMrr)}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="font-sans text-slate-500">Churned MRR</span>
              <span className="text-red-600">-{formatCurrency(hovered.churnedMrr)}</span>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-1 mt-1">
              <span className="font-sans text-slate-500">Run-Rate ARR</span>
              <span className="text-slate-900 font-semibold">{formatCurrency(hovered.arr, true)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface BoardCasesChartProps {
  downsideMonths: MonthlyProjection[];
  baseMonths: MonthlyProjection[];
  upsideMonths: MonthlyProjection[];
  startingCash: number;
}

export const BoardCasesChart: React.FC<BoardCasesChartProps> = ({
  downsideMonths,
  baseMonths,
  upsideMonths,
  startingCash,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 840;
  const height = 270;
  const pad = { top: 24, right: 24, bottom: 38, left: 68 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const { minVal, ticks, yFor, xFor, downsidePath, basePath, upsidePath, bandPath } = useMemo(() => {
    const allValues = [
      startingCash,
      ...downsideMonths.map((m) => m.endingCash),
      ...baseMonths.map((m) => m.endingCash),
      ...upsideMonths.map((m) => m.endingCash),
    ];
    const rawMin = Math.min(0, ...allValues);
    const rawMax = Math.max(startingCash, ...allValues, 50000);
    const scale = getNiceTicks(rawMin, rawMax, 5);

    const yFn = (val: number) => {
      const ratio = (val - scale.min) / (scale.max - scale.min || 1);
      return pad.top + plotH - ratio * plotH;
    };

    const len = baseMonths.length;
    const xFn = (idx: number) => {
      if (len <= 1) return pad.left;
      return pad.left + (idx / (len - 1)) * plotW;
    };

    const toPath = (arr: MonthlyProjection[]) =>
      arr
        .map((m, i) => `${i === 0 ? 'M' : 'L'} ${xFn(i).toFixed(1)} ${yFn(m.endingCash).toFixed(1)}`)
        .join(' ');

    const upPts = upsideMonths.map((m, i) => `${xFn(i).toFixed(1)} ${yFn(m.endingCash).toFixed(1)}`);
    const dnPts = downsideMonths
      .map((m, i) => `${xFn(i).toFixed(1)} ${yFn(m.endingCash).toFixed(1)}`)
      .reverse();
    const band =
      upPts.length > 0 && dnPts.length > 0
        ? `M ${upPts.join(' L ')} L ${dnPts.join(' L ')} Z`
        : '';

    return {
      minVal: scale.min,
      ticks: scale.ticks,
      yFor: yFn,
      xFor: xFn,
      downsidePath: toPath(downsideMonths),
      basePath: toPath(baseMonths),
      upsidePath: toPath(upsideMonths),
      bandPath: band,
    };
  }, [downsideMonths, baseMonths, upsideMonths, startingCash, plotH, plotW, pad.left, pad.top]);

  const zeroY = yFor(0);
  const xTickStep = baseMonths.length <= 24 ? 3 : baseMonths.length <= 48 ? 6 : 12;
  const hoveredBase = hoverIdx !== null ? baseMonths[hoverIdx] : null;
  const hoveredDown = hoverIdx !== null ? downsideMonths[hoverIdx] : null;
  const hoveredUp = hoverIdx !== null ? upsideMonths[hoverIdx] : null;

  return (
    <div className="relative w-full select-none">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Downside, Base, and Upside cash trajectory comparison chart"
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <clipPath id="boardPlotClip">
            <rect x={pad.left} y={pad.top} width={plotW} height={plotH} />
          </clipPath>
        </defs>

        {minVal < 0 && (
          <rect
            x={pad.left}
            y={zeroY}
            width={plotW}
            height={Math.max(0, pad.top + plotH - zeroY)}
            fill="#fef2f2"
          />
        )}

        {ticks.map((tick) => {
          const y = yFor(tick);
          const isZero = tick === 0;
          return (
            <g key={tick}>
              <line
                x1={pad.left}
                x2={pad.left + plotW}
                y1={y}
                y2={y}
                stroke={isZero ? '#dc2626' : '#e2e8f0'}
                strokeWidth={isZero ? 1.25 : 1}
                strokeDasharray={isZero ? '4 4' : undefined}
              />
              <text
                x={pad.left - 10}
                y={y + 4}
                textAnchor="end"
                className={`text-[11px] font-mono tabular-nums ${
                  isZero ? 'fill-red-600 font-semibold' : 'fill-slate-500'
                }`}
              >
                {formatCurrency(tick, true)}
              </text>
            </g>
          );
        })}

        <g clipPath="url(#boardPlotClip)">
          {bandPath && <path d={bandPath} fill="#0f766e" fillOpacity={0.07} />}
          <path
            d={upsidePath}
            fill="none"
            stroke="#16a34a"
            strokeWidth="2"
            strokeDasharray="5 3"
            strokeLinejoin="round"
          />
          <path
            d={downsidePath}
            fill="none"
            stroke="#d97706"
            strokeWidth="2"
            strokeDasharray="4 3"
            strokeLinejoin="round"
          />
          <path
            d={basePath}
            fill="none"
            stroke="#0f766e"
            strokeWidth="2.75"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </g>

        {baseMonths.map((m, i) => {
          const isFirst = i === 0;
          const isLast = i === baseMonths.length - 1;
          const isStep = (i + 1) % xTickStep === 0;
          if (!isFirst && !isLast && !isStep) return null;
          return (
            <text
              key={m.monthIndex}
              x={xFor(i)}
              y={height - 10}
              textAnchor={isFirst ? 'start' : isLast ? 'end' : 'middle'}
              className="text-[11px] font-mono fill-slate-500 tabular-nums"
            >
              {m.shortDateLabel}
            </text>
          );
        })}

        {hoverIdx !== null && hoveredBase && hoveredDown && hoveredUp && (
          <g>
            <line
              x1={xFor(hoverIdx)}
              x2={xFor(hoverIdx)}
              y1={pad.top}
              y2={pad.top + plotH}
              stroke="#475569"
              strokeWidth={1}
              strokeDasharray="2 2"
            />
            <circle cx={xFor(hoverIdx)} cy={yFor(hoveredUp.endingCash)} r={4} fill="#16a34a" stroke="#fff" strokeWidth={1.5} />
            <circle cx={xFor(hoverIdx)} cy={yFor(hoveredBase.endingCash)} r={4.5} fill="#0f766e" stroke="#fff" strokeWidth={2} />
            <circle cx={xFor(hoverIdx)} cy={yFor(hoveredDown.endingCash)} r={4} fill="#d97706" stroke="#fff" strokeWidth={1.5} />
          </g>
        )}

        {baseMonths.map((m, i) => {
          const colW = plotW / Math.max(1, baseMonths.length);
          return (
            <rect
              key={`hit-board-${m.monthIndex}`}
              x={xFor(i) - colW / 2}
              y={pad.top}
              width={colW}
              height={plotH}
              fill="transparent"
              onMouseEnter={() => setHoverIdx(i)}
            />
          );
        })}
      </svg>

      {hoverIdx !== null && hoveredBase && hoveredDown && hoveredUp && (
        <div
          className="pointer-events-none absolute top-2 z-10 w-60 rounded-lg border border-slate-200 bg-white/95 p-3 shadow-sm backdrop-blur-xs text-xs"
          style={{
            left: hoverIdx > baseMonths.length * 0.65 ? undefined : '80px',
            right: hoverIdx > baseMonths.length * 0.65 ? '28px' : undefined,
          }}
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-1.5 mb-2">
            <span className="font-semibold text-slate-900">
              M{hoveredBase.monthIndex} · {hoveredBase.dateLabel}
            </span>
          </div>
          <div className="space-y-1 font-mono tabular-nums">
            <div className="flex justify-between">
              <span className="font-sans text-green-700">Upside Cash</span>
              <span className="font-semibold text-green-700">{formatCurrency(hoveredUp.endingCash)}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-sans text-teal-800">Base Cash</span>
              <span className="font-semibold text-slate-900">{formatCurrency(hoveredBase.endingCash)}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-sans text-amber-700">Downside Cash</span>
              <span className="font-semibold text-amber-700">{formatCurrency(hoveredDown.endingCash)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface CashWaterfallChartProps {
  steps: CashWaterfallStep[];
}

export const CashWaterfallChart: React.FC<CashWaterfallChartProps> = ({ steps }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 840;
  const height = 260;
  const pad = { top: 28, right: 20, bottom: 48, left: 68 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const { ticks, yFor, xFor, barWidth } = useMemo(() => {
    const vals = [0];
    for (const s of steps) {
      vals.push(s.startY, s.endY);
    }
    const rawMin = Math.min(0, ...vals);
    const rawMax = Math.max(50000, ...vals);
    const scale = getNiceTicks(rawMin, rawMax, 5);

    const yFn = (val: number) => {
      const ratio = (val - scale.min) / (scale.max - scale.min || 1);
      return pad.top + plotH - ratio * plotH;
    };

    const stepW = plotW / Math.max(1, steps.length);
    const bw = Math.min(54, Math.max(20, stepW * 0.62));
    const xFn = (idx: number) => pad.left + idx * stepW + stepW / 2;

    return {
      ticks: scale.ticks,
      yFor: yFn,
      xFor: xFn,
      barWidth: bw,
    };
  }, [steps, plotH, plotW, pad.left, pad.top]);

  const hovered = hoverIdx !== null ? steps[hoverIdx] : null;
  const zeroY = yFor(0);

  return (
    <div className="relative w-full select-none">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Cumulative cash flow waterfall chart"
        onMouseLeave={() => setHoverIdx(null)}
      >
        {ticks.map((tick) => {
          const y = yFor(tick);
          const isZero = tick === 0;
          return (
            <g key={tick}>
              <line
                x1={pad.left}
                x2={pad.left + plotW}
                y1={y}
                y2={y}
                stroke={isZero ? '#94a3b8' : '#e2e8f0'}
                strokeWidth={isZero ? 1.25 : 1}
              />
              <text
                x={pad.left - 10}
                y={y + 4}
                textAnchor="end"
                className="text-[11px] font-mono tabular-nums fill-slate-500"
              >
                {formatCurrency(tick, true)}
              </text>
            </g>
          );
        })}

        {/* Connector lines + floating waterfall bars */}
        {steps.map((step, i) => {
          const cx = xFor(i);
          const y1 = yFor(step.startY);
          const y2 = yFor(step.endY);
          const top = Math.min(y1, y2);
          const h = Math.max(3, Math.abs(y1 - y2));
          const isHovered = hoverIdx === i;

          const fill =
            step.kind === 'total'
              ? step.endY < 0
                ? '#dc2626'
                : '#0f172a'
              : step.kind === 'positive'
              ? '#0f766e'
              : '#d97706';

          const nextStep = steps[i + 1];
          const connectorY = yFor(step.endY);

          return (
            <g key={step.id}>
              {nextStep && (
                <line
                  x1={cx + barWidth / 2}
                  x2={xFor(i + 1) - barWidth / 2}
                  y1={connectorY}
                  y2={connectorY}
                  stroke="#cbd5e1"
                  strokeWidth={1}
                  strokeDasharray="3 3"
                />
              )}
              <rect
                x={cx - barWidth / 2}
                y={top}
                width={barWidth}
                height={h}
                rx={2.5}
                fill={fill}
                opacity={hoverIdx === null || isHovered ? 0.92 : 0.55}
              />
              <text
                x={cx}
                y={Math.max(12, top - 6)}
                textAnchor="middle"
                className={`text-[10px] font-mono font-semibold tabular-nums ${
                  step.kind === 'total'
                    ? 'fill-slate-800'
                    : step.kind === 'positive'
                    ? 'fill-teal-800'
                    : 'fill-amber-800'
                }`}
              >
                {step.kind === 'total'
                  ? formatCurrency(step.amount, true)
                  : formatSignedCurrency(step.amount, true)}
              </text>
              <text
                x={cx}
                y={height - 16}
                textAnchor="middle"
                className="text-[10px] font-sans fill-slate-600"
              >
                {step.label}
              </text>
              <rect
                x={cx - plotW / steps.length / 2}
                y={pad.top}
                width={plotW / steps.length}
                height={plotH}
                fill="transparent"
                onMouseEnter={() => setHoverIdx(i)}
              />
            </g>
          );
        })}

        {zeroY > 0 && (
          <line
            x1={pad.left}
            x2={pad.left + plotW}
            y1={zeroY}
            y2={zeroY}
            stroke="#94a3b8"
            strokeWidth={1}
          />
        )}
      </svg>

      {hovered && (
        <div className="pointer-events-none absolute top-2 right-6 z-10 w-56 rounded-lg border border-slate-200 bg-white/95 p-2.5 shadow-sm text-xs">
          <div className="font-semibold text-slate-900">{hovered.label}</div>
          <div className="mt-1 flex justify-between font-mono tabular-nums">
            <span className="font-sans text-slate-500">
              {hovered.kind === 'total' ? 'Cash Balance' : 'Horizon Impact'}
            </span>
            <span
              className={`font-semibold ${
                hovered.kind === 'total'
                  ? 'text-slate-900'
                  : hovered.amount >= 0
                  ? 'text-teal-700'
                  : 'text-amber-700'
              }`}
            >
              {hovered.kind === 'total'
                ? formatCurrency(hovered.amount)
                : formatSignedCurrency(hovered.amount)}
            </span>
          </div>
          {hovered.kind !== 'total' && (
            <div className="mt-0.5 flex justify-between font-mono tabular-nums text-[11px] text-slate-500">
              <span className="font-sans">Running Cash</span>
              <span>{formatCurrency(hovered.endY)}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

interface DepartmentOpexChartProps {
  months: MonthlyProjection[];
}

export const DepartmentOpexChart: React.FC<DepartmentOpexChartProps> = ({ months }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 840;
  const height = 270;
  const pad = { top: 24, right: 24, bottom: 38, left: 68 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const { ticks, yFor, xFor, barWidth } = useMemo(() => {
    const maxVal = Math.max(10000, ...months.map((m) => m.totalOpex));
    const scale = getNiceTicks(0, maxVal, 5);

    const yFn = (val: number) => {
      const ratio = (val - scale.min) / (scale.max - scale.min || 1);
      return pad.top + plotH - ratio * plotH;
    };

    const stepW = plotW / Math.max(1, months.length);
    const bw = Math.max(4, Math.min(20, stepW * 0.64));
    const xFn = (idx: number) => pad.left + idx * stepW + stepW / 2;

    return { ticks: scale.ticks, yFor: yFn, xFor: xFn, barWidth: bw };
  }, [months, plotH, plotW, pad.left, pad.top]);

  const hovered = hoverIdx !== null ? months[hoverIdx] : null;
  const xTickStep = months.length <= 24 ? 3 : months.length <= 48 ? 6 : 12;

  return (
    <div className="relative w-full select-none">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Department operating expense breakdown chart"
        onMouseLeave={() => setHoverIdx(null)}
      >
        {ticks.map((tick) => {
          const y = yFor(tick);
          return (
            <g key={tick}>
              <line
                x1={pad.left}
                x2={pad.left + plotW}
                y1={y}
                y2={y}
                stroke={tick === 0 ? '#94a3b8' : '#e2e8f0'}
                strokeWidth={tick === 0 ? 1.25 : 1}
              />
              <text
                x={pad.left - 10}
                y={y + 4}
                textAnchor="end"
                className="text-[11px] font-mono tabular-nums fill-slate-500"
              >
                {formatCurrency(tick, true)}
              </text>
            </g>
          );
        })}

        {months.map((m, i) => {
          const cx = xFor(i);
          const eng = m.departmentPayroll?.Engineering || 0;
          const prod = m.departmentPayroll?.['Product & Design'] || 0;
          const gtm =
            (m.departmentPayroll?.['Go-to-Market'] || 0) +
            m.marketingSpend +
            m.salesCommissionCost;
          const opsOverhead =
            (m.departmentPayroll?.Operations || 0) + m.fixedOpex + m.variableOpex;

          const s1 = eng;
          const s2 = s1 + prod;
          const s3 = s2 + gtm;
          const s4 = s3 + opsOverhead;

          const y0 = yFor(0);
          const y1 = yFor(s1);
          const y2 = yFor(s2);
          const y3 = yFor(s3);
          const y4 = yFor(s4);
          const isHovered = hoverIdx === i;

          return (
            <g key={m.monthIndex} opacity={hoverIdx === null || isHovered ? 0.92 : 0.55}>
              <rect x={cx - barWidth / 2} y={y1} width={barWidth} height={Math.max(0, y0 - y1)} fill="#1e293b" />
              <rect x={cx - barWidth / 2} y={y2} width={barWidth} height={Math.max(0, y1 - y2)} fill="#0284c7" />
              <rect x={cx - barWidth / 2} y={y3} width={barWidth} height={Math.max(0, y2 - y3)} fill="#0f766e" />
              <rect x={cx - barWidth / 2} y={y4} width={barWidth} height={Math.max(0, y3 - y4)} fill="#cbd5e1" rx={1} />
            </g>
          );
        })}

        {months.map((m, i) => {
          const isFirst = i === 0;
          const isLast = i === months.length - 1;
          const isStep = (i + 1) % xTickStep === 0;
          if (!isFirst && !isLast && !isStep) return null;
          return (
            <text
              key={m.monthIndex}
              x={xFor(i)}
              y={height - 10}
              textAnchor={isFirst ? 'start' : isLast ? 'end' : 'middle'}
              className="text-[11px] font-mono fill-slate-500 tabular-nums"
            >
              {m.shortDateLabel}
            </text>
          );
        })}

        {months.map((m, i) => {
          const stepW = plotW / Math.max(1, months.length);
          return (
            <rect
              key={`hit-dept-${m.monthIndex}`}
              x={xFor(i) - stepW / 2}
              y={pad.top}
              width={stepW}
              height={plotH}
              fill="transparent"
              onMouseEnter={() => setHoverIdx(i)}
            />
          );
        })}
      </svg>

      {hoverIdx !== null && hovered && (
        <div
          className="pointer-events-none absolute top-2 z-10 w-64 rounded-lg border border-slate-200 bg-white/95 p-3 shadow-sm backdrop-blur-xs text-xs"
          style={{
            left: hoverIdx > months.length * 0.65 ? undefined : '80px',
            right: hoverIdx > months.length * 0.65 ? '28px' : undefined,
          }}
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-1.5 mb-2">
            <span className="font-semibold text-slate-900">
              M{hovered.monthIndex} · {hovered.dateLabel}
            </span>
            <span className="font-mono text-slate-500">{hovered.activeHeadcount} HC</span>
          </div>
          <div className="space-y-1 font-mono tabular-nums">
            <div className="flex justify-between">
              <span className="font-sans text-slate-700">Engineering</span>
              <span>{formatCurrency(hovered.departmentPayroll?.Engineering || 0)}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-sans text-sky-700">Product & Design</span>
              <span>{formatCurrency(hovered.departmentPayroll?.['Product & Design'] || 0)}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-sans text-teal-800">GTM (Payroll + S&M + Comm)</span>
              <span>
                {formatCurrency(
                  (hovered.departmentPayroll?.['Go-to-Market'] || 0) +
                    hovered.marketingSpend +
                    hovered.salesCommissionCost
                )}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="font-sans text-slate-500">Ops & Overhead</span>
              <span>
                {formatCurrency(
                  (hovered.departmentPayroll?.Operations || 0) +
                    hovered.fixedOpex +
                    hovered.variableOpex
                )}
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-1 mt-1 font-semibold">
              <span className="font-sans text-slate-900">Total OpEx</span>
              <span className="text-slate-900">{formatCurrency(hovered.totalOpex)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface MrrBridgeChartProps {
  months: MonthlyProjection[];
}

export const MrrBridgeChart: React.FC<MrrBridgeChartProps> = ({ months }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 840;
  const height = 250;
  const pad = { top: 24, right: 24, bottom: 36, left: 68 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const { ticks, yFor, xFor, barWidth, netNewLine } = useMemo(() => {
    const vals: number[] = [0];
    for (const m of months) {
      vals.push(m.newMrr + m.expansionMrr, -m.churnedMrr, m.netNewMrr);
    }
    const rawMin = Math.min(-1000, ...vals);
    const rawMax = Math.max(2000, ...vals);
    const scale = getNiceTicks(rawMin, rawMax, 5);

    const yFn = (v: number) => {
      const ratio = (v - scale.min) / (scale.max - scale.min || 1);
      return pad.top + plotH - ratio * plotH;
    };

    const stepW = plotW / Math.max(1, months.length);
    const bw = Math.max(4, Math.min(18, stepW * 0.62));
    const xFn = (idx: number) => pad.left + idx * stepW + stepW / 2;

    const netLine = months
      .map((m, i) => `${i === 0 ? 'M' : 'L'} ${xFn(i).toFixed(1)} ${yFn(m.netNewMrr).toFixed(1)}`)
      .join(' ');

    return {
      ticks: scale.ticks,
      yFor: yFn,
      xFor: xFn,
      barWidth: bw,
      netNewLine: netLine,
    };
  }, [months, plotH, plotW, pad.left, pad.top]);

  const zeroY = yFor(0);
  const hovered = hoverIdx !== null ? months[hoverIdx] : null;
  const xTickStep = months.length <= 24 ? 3 : months.length <= 48 ? 6 : 12;

  return (
    <div className="relative w-full select-none">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Monthly MRR bridge chart showing new, GTM, expansion, and churned MRR"
        onMouseLeave={() => setHoverIdx(null)}
      >
        {ticks.map((tick) => {
          const y = yFor(tick);
          const isZero = tick === 0;
          return (
            <g key={tick}>
              <line
                x1={pad.left}
                x2={pad.left + plotW}
                y1={y}
                y2={y}
                stroke={isZero ? '#64748b' : '#e2e8f0'}
                strokeWidth={isZero ? 1.25 : 1}
              />
              <text
                x={pad.left - 10}
                y={y + 4}
                textAnchor="end"
                className="text-[11px] font-mono tabular-nums fill-slate-500"
              >
                {formatSignedCurrency(tick, true)}
              </text>
            </g>
          );
        })}

        {months.map((m, i) => {
          const cx = xFor(i);
          const gtm = m.gtmPaidNewMrr + m.gtmHireNewMrr;
          const s1 = m.organicNewMrr;
          const s2 = s1 + gtm;
          const s3 = s2 + m.expansionMrr;

          const y1 = yFor(s1);
          const y2 = yFor(s2);
          const y3 = yFor(s3);
          const yChurn = yFor(-m.churnedMrr);
          const isHovered = hoverIdx === i;

          return (
            <g key={m.monthIndex} opacity={hoverIdx === null || isHovered ? 0.9 : 0.52}>
              <rect x={cx - barWidth / 2} y={y1} width={barWidth} height={Math.max(0, zeroY - y1)} fill="#0f766e" />
              <rect x={cx - barWidth / 2} y={y2} width={barWidth} height={Math.max(0, y1 - y2)} fill="#0284c7" />
              <rect x={cx - barWidth / 2} y={y3} width={barWidth} height={Math.max(0, y2 - y3)} fill="#16a34a" rx={1} />
              <rect
                x={cx - barWidth / 2}
                y={zeroY}
                width={barWidth}
                height={Math.max(0, yChurn - zeroY)}
                fill="#dc2626"
                rx={1}
              />
            </g>
          );
        })}

        <path d={netNewLine} fill="none" stroke="#0f172a" strokeWidth="2" strokeLinejoin="round" />

        {months.map((m, i) => {
          const isFirst = i === 0;
          const isLast = i === months.length - 1;
          const isStep = (i + 1) % xTickStep === 0;
          if (!isFirst && !isLast && !isStep) return null;
          return (
            <text
              key={m.monthIndex}
              x={xFor(i)}
              y={height - 10}
              textAnchor={isFirst ? 'start' : isLast ? 'end' : 'middle'}
              className="text-[11px] font-mono fill-slate-500 tabular-nums"
            >
              {m.shortDateLabel}
            </text>
          );
        })}

        {months.map((m, i) => {
          const stepW = plotW / Math.max(1, months.length);
          return (
            <rect
              key={`hit-bridge-${m.monthIndex}`}
              x={xFor(i) - stepW / 2}
              y={pad.top}
              width={stepW}
              height={plotH}
              fill="transparent"
              onMouseEnter={() => setHoverIdx(i)}
            />
          );
        })}
      </svg>

      {hoverIdx !== null && hovered && (
        <div
          className="pointer-events-none absolute top-2 z-10 w-64 rounded-lg border border-slate-200 bg-white/95 p-3 shadow-sm backdrop-blur-xs text-xs"
          style={{
            left: hoverIdx > months.length * 0.65 ? undefined : '80px',
            right: hoverIdx > months.length * 0.65 ? '28px' : undefined,
          }}
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-1.5 mb-2">
            <span className="font-semibold text-slate-900">
              M{hovered.monthIndex} · {hovered.dateLabel}
            </span>
            <span className="font-mono text-slate-500">{formatCurrency(hovered.endingMrr)} MRR</span>
          </div>
          <div className="space-y-1 font-mono tabular-nums">
            <div className="flex justify-between">
              <span className="font-sans text-teal-800">+ Organic New MRR</span>
              <span className="text-teal-700">+{formatCurrency(hovered.organicNewMrr)}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-sans text-sky-700">+ GTM Spend & Reps</span>
              <span className="text-sky-700">
                +{formatCurrency(hovered.gtmPaidNewMrr + hovered.gtmHireNewMrr)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="font-sans text-green-700">+ Expansion MRR</span>
              <span className="text-green-700">+{formatCurrency(hovered.expansionMrr)}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-sans text-red-600">- Churned MRR</span>
              <span className="text-red-600">-{formatCurrency(hovered.churnedMrr)}</span>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-1 mt-1 font-semibold">
              <span className="font-sans text-slate-900">Net New MRR</span>
              <span className={hovered.netNewMrr >= 0 ? 'text-green-700' : 'text-red-600'}>
                {formatSignedCurrency(hovered.netNewMrr)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface CashMonteCarloChartProps {
  bands: MonteCarloMonthBand[];
  deterministicMonths: MonthlyProjection[];
  startingCash: number;
}

export const CashMonteCarloChart: React.FC<CashMonteCarloChartProps> = ({
  bands,
  deterministicMonths,
  startingCash,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 840;
  const height = 310;
  const pad = { top: 26, right: 24, bottom: 40, left: 68 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const {
    minVal,
    ticks,
    xFor,
    yFor,
    outerBandPath,
    innerBandPath,
    p90Line,
    p50Line,
    p10Line,
    detLine,
  } = useMemo(() => {
    const vals = [startingCash];
    for (const b of bands) {
      vals.push(b.p10Cash, b.p90Cash);
    }
    for (const m of deterministicMonths) {
      vals.push(m.endingCash);
    }
    const scale = getNiceTicks(Math.min(0, ...vals), Math.max(50000, ...vals), 5);
    const yFn = (val: number) => {
      const ratio = (val - scale.min) / (scale.max - scale.min || 1);
      return pad.top + plotH - ratio * plotH;
    };
    const xFn = (idx: number) => {
      if (bands.length <= 1) return pad.left;
      return pad.left + (idx / (bands.length - 1)) * plotW;
    };

    const buildLine = (pts: Array<{ x: number; y: number }>) =>
      pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');

    const buildPolygon = (
      upper: Array<{ x: number; y: number }>,
      lower: Array<{ x: number; y: number }>
    ) => {
      if (upper.length === 0) return '';
      const top = buildLine(upper);
      const bottom = [...lower]
        .reverse()
        .map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
        .join(' ');
      return `${top} ${bottom} Z`;
    };

    const p90Pts = bands.map((b, i) => ({ x: xFn(i), y: yFn(b.p90Cash) }));
    const p75Pts = bands.map((b, i) => ({ x: xFn(i), y: yFn(b.p75Cash) }));
    const p50Pts = bands.map((b, i) => ({ x: xFn(i), y: yFn(b.p50Cash) }));
    const p25Pts = bands.map((b, i) => ({ x: xFn(i), y: yFn(b.p25Cash) }));
    const p10Pts = bands.map((b, i) => ({ x: xFn(i), y: yFn(b.p10Cash) }));
    const detPts = deterministicMonths.slice(0, bands.length).map((m, i) => ({
      x: xFn(i),
      y: yFn(m.endingCash),
    }));

    return {
      minVal: scale.min,
      ticks: scale.ticks,
      xFor: xFn,
      yFor: yFn,
      outerBandPath: buildPolygon(p90Pts, p10Pts),
      innerBandPath: buildPolygon(p75Pts, p25Pts),
      p90Line: buildLine(p90Pts),
      p50Line: buildLine(p50Pts),
      p10Line: buildLine(p10Pts),
      detLine: buildLine(detPts),
    };
  }, [bands, deterministicMonths, startingCash, plotH, plotW, pad.left, pad.top]);

  const zeroY = yFor(0);
  const hovered = hoverIdx !== null ? bands[hoverIdx] : null;
  const xTickStep = bands.length <= 24 ? 3 : bands.length <= 48 ? 6 : 12;

  return (
    <div className="relative w-full select-none">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Monte Carlo cash runway probability fan chart"
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <clipPath id="mcPlotClip">
            <rect x={pad.left} y={pad.top} width={plotW} height={plotH} />
          </clipPath>
        </defs>

        {minVal < 0 && (
          <rect
            x={pad.left}
            y={zeroY}
            width={plotW}
            height={Math.max(0, pad.top + plotH - zeroY)}
            fill="#fef2f2"
          />
        )}

        {ticks.map((tick) => {
          const y = yFor(tick);
          const isZero = tick === 0;
          return (
            <g key={tick}>
              <line
                x1={pad.left}
                x2={pad.left + plotW}
                y1={y}
                y2={y}
                stroke={isZero ? '#dc2626' : '#e2e8f0'}
                strokeWidth={isZero ? 1.25 : 1}
                strokeDasharray={isZero ? '4 4' : undefined}
              />
              <text
                x={pad.left - 10}
                y={y + 4}
                textAnchor="end"
                className={`text-[11px] font-mono tabular-nums ${
                  isZero ? 'fill-red-600 font-semibold' : 'fill-slate-500'
                }`}
              >
                {formatCurrency(tick, true)}
              </text>
            </g>
          );
        })}

        <g clipPath="url(#mcPlotClip)">
          {outerBandPath && <path d={outerBandPath} fill="#0284c7" fillOpacity="0.11" />}
          {innerBandPath && <path d={innerBandPath} fill="#0f766e" fillOpacity="0.16" />}
          {detLine && (
            <path
              d={detLine}
              fill="none"
              stroke="#64748b"
              strokeWidth="1.5"
              strokeDasharray="2 3"
            />
          )}
          {p90Line && (
            <path
              d={p90Line}
              fill="none"
              stroke="#16a34a"
              strokeWidth="1.75"
              strokeDasharray="5 3"
            />
          )}
          {p10Line && (
            <path
              d={p10Line}
              fill="none"
              stroke="#d97706"
              strokeWidth="1.75"
              strokeDasharray="5 3"
            />
          )}
          {p50Line && (
            <path
              d={p50Line}
              fill="none"
              stroke="#0f766e"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
          )}
        </g>

        {bands.map((b, i) => {
          const isFirst = i === 0;
          const isLast = i === bands.length - 1;
          const isStep = (i + 1) % xTickStep === 0;
          if (!isFirst && !isLast && !isStep) return null;
          return (
            <text
              key={b.monthIndex}
              x={xFor(i)}
              y={height - 12}
              textAnchor={isFirst ? 'start' : isLast ? 'end' : 'middle'}
              className="text-[11px] font-mono fill-slate-500 tabular-nums"
            >
              {b.shortDateLabel}
            </text>
          );
        })}

        {hoverIdx !== null && hovered && (
          <g>
            <line
              x1={xFor(hoverIdx)}
              x2={xFor(hoverIdx)}
              y1={pad.top}
              y2={pad.top + plotH}
              stroke="#475569"
              strokeWidth={1}
              strokeDasharray="3 3"
            />
            <circle cx={xFor(hoverIdx)} cy={yFor(hovered.p90Cash)} r={3.5} fill="#16a34a" stroke="#fff" strokeWidth={1.5} />
            <circle cx={xFor(hoverIdx)} cy={yFor(hovered.p50Cash)} r={4} fill="#0f766e" stroke="#fff" strokeWidth={1.5} />
            <circle cx={xFor(hoverIdx)} cy={yFor(hovered.p10Cash)} r={3.5} fill="#d97706" stroke="#fff" strokeWidth={1.5} />
          </g>
        )}

        {bands.map((b, i) => {
          const stepW = plotW / Math.max(1, bands.length - 1);
          return (
            <rect
              key={`mc-hit-${b.monthIndex}`}
              x={Math.max(pad.left, xFor(i) - stepW / 2)}
              y={pad.top}
              width={stepW}
              height={plotH}
              fill="transparent"
              onMouseEnter={() => setHoverIdx(i)}
            />
          );
        })}
      </svg>

      {hoverIdx !== null && hovered && (
        <div
          className="pointer-events-none absolute top-2 z-10 w-64 rounded-lg border border-slate-200 bg-white/95 p-3 shadow-sm backdrop-blur-xs text-xs"
          style={{
            left: hoverIdx > bands.length * 0.65 ? undefined : '80px',
            right: hoverIdx > bands.length * 0.65 ? '28px' : undefined,
          }}
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-1.5 mb-2">
            <span className="font-semibold text-slate-900">
              M{hovered.monthIndex} · {hovered.dateLabel}
            </span>
            <span
              className={`font-mono font-semibold ${
                hovered.survivalRatePct >= 80
                  ? 'text-green-700'
                  : hovered.survivalRatePct >= 55
                  ? 'text-amber-700'
                  : 'text-red-600'
              }`}
            >
              {hovered.survivalRatePct.toFixed(0)}% alive
            </span>
          </div>
          <div className="space-y-1 font-mono tabular-nums">
            <div className="flex justify-between">
              <span className="font-sans text-green-700">P90 Upside Cash</span>
              <span className="text-slate-900">{formatCurrency(hovered.p90Cash)}</span>
            </div>
            <div className="flex justify-between font-semibold">
              <span className="font-sans text-teal-800">P50 Median Cash</span>
              <span className="text-slate-900">{formatCurrency(hovered.p50Cash)}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-sans text-amber-700">P10 Downside Cash</span>
              <span className={hovered.p10Cash <= 0 ? 'text-red-600 font-semibold' : 'text-slate-900'}>
                {formatCurrency(hovered.p10Cash)}
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-1 mt-1 text-[11px] text-slate-500">
              <span className="font-sans">P50 Median ARR</span>
              <span>{formatCurrency(hovered.p50Mrr * 12, true)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface ActualVsPlanChartProps {
  months: MonthlyProjection[];
  metric: 'mrr' | 'opex' | 'cash';
}

export const ActualVsPlanChart: React.FC<ActualVsPlanChartProps> = ({ months, metric }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 840;
  const height = 270;
  const pad = { top: 24, right: 24, bottom: 38, left: 68 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const getValues = (m: MonthlyProjection) => {
    if (metric === 'mrr') {
      return { actual: m.endingMrr, plan: m.baselineEndingMrr, lowerIsBetter: false };
    }
    if (metric === 'opex') {
      return { actual: m.totalOpex, plan: m.baselineTotalOpex, lowerIsBetter: true };
    }
    return { actual: m.endingCash, plan: m.baselineEndingCash, lowerIsBetter: false };
  };

  const {
    ticks,
    yFor,
    xFor,
    planPath,
    actualPath,
    reforecastPath,
    varianceAreaPath,
    lastActualIdx,
  } = useMemo(() => {
    const vals: number[] = [0];
    let lastAct = -1;
    months.forEach((m, i) => {
      const { actual, plan } = getValues(m);
      vals.push(actual, plan);
      if (m.isActual || m.hasOverride) lastAct = i;
    });

    const rawMin = Math.min(0, ...vals);
    const rawMax = Math.max(10000, ...vals);
    const scale = getNiceTicks(rawMin, rawMax, 5);

    const yFn = (v: number) => {
      const ratio = (v - scale.min) / (scale.max - scale.min || 1);
      return pad.top + plotH - ratio * plotH;
    };

    const xFn = (idx: number) => {
      if (months.length <= 1) return pad.left;
      return pad.left + (idx / (months.length - 1)) * plotW;
    };

    const planPts = months.map((m, i) => ({ x: xFn(i), y: yFn(getValues(m).plan) }));
    const actualPts = months.map((m, i) => ({ x: xFn(i), y: yFn(getValues(m).actual) }));

    const pPath = planPts
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');

    const closedPts = lastAct >= 0 ? actualPts.slice(0, lastAct + 1) : [];
    const actPath =
      closedPts.length > 1
        ? closedPts
            .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
            .join(' ')
        : '';

    const forwardPts = lastAct >= 0 ? actualPts.slice(lastAct) : actualPts;
    const refPath = forwardPts
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');

    const revPlan = [...planPts].reverse();
    const vArea =
      actualPts.length > 0
        ? `M ${actualPts.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' L ')} L ${revPlan
            .map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
            .join(' L ')} Z`
        : '';

    return {
      ticks: scale.ticks,
      yFor: yFn,
      xFor: xFn,
      planPath: pPath,
      actualPath: actPath,
      reforecastPath: refPath,
      varianceAreaPath: vArea,
      lastActualIdx: lastAct,
    };
  }, [months, metric, plotH, plotW, pad.left, pad.top]);

  const hovered = hoverIdx !== null ? months[hoverIdx] : null;
  const hoveredVals = hovered ? getValues(hovered) : null;
  const xTickStep = months.length <= 24 ? 3 : months.length <= 48 ? 6 : 12;

  return (
    <div className="relative w-full select-none">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label={`Actual versus plan variance chart for ${metric}`}
        onMouseLeave={() => setHoverIdx(null)}
      >
        {ticks.map((tick) => {
          const y = yFor(tick);
          const isZero = tick === 0;
          return (
            <g key={tick}>
              <line
                x1={pad.left}
                x2={pad.left + plotW}
                y1={y}
                y2={y}
                stroke={isZero ? '#94a3b8' : '#e2e8f0'}
                strokeWidth={isZero ? 1.25 : 1}
              />
              <text
                x={pad.left - 10}
                y={y + 4}
                textAnchor="end"
                className="text-[11px] font-mono tabular-nums fill-slate-500"
              >
                {formatCurrency(tick, true)}
              </text>
            </g>
          );
        })}

        {lastActualIdx >= 0 && lastActualIdx < months.length - 1 && (
          <g>
            <line
              x1={xFor(lastActualIdx)}
              x2={xFor(lastActualIdx)}
              y1={pad.top}
              y2={pad.top + plotH}
              stroke="#475569"
              strokeWidth={1.25}
              strokeDasharray="3 3"
            />
            <text
              x={Math.min(pad.left + plotW - 44, Math.max(pad.left + 44, xFor(lastActualIdx)))}
              y={pad.top - 8}
              textAnchor="middle"
              className="text-[10px] font-mono font-semibold fill-slate-700"
            >
              Closed M{months[lastActualIdx].monthIndex}
            </text>
          </g>
        )}

        {varianceAreaPath && <path d={varianceAreaPath} fill="#0f766e" fillOpacity={0.09} />}
        {planPath && (
          <path
            d={planPath}
            fill="none"
            stroke="#94a3b8"
            strokeWidth="2"
            strokeDasharray="5 4"
            strokeLinejoin="round"
          />
        )}
        {reforecastPath && (
          <path
            d={reforecastPath}
            fill="none"
            stroke="#0f766e"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        )}
        {actualPath && (
          <path
            d={actualPath}
            fill="none"
            stroke="#0f172a"
            strokeWidth="2.75"
            strokeLinejoin="round"
          />
        )}

        {months.map((m, i) => {
          if (!m.isActual && !m.hasOverride) return null;
          const { actual } = getValues(m);
          return (
            <circle
              key={`bva-dot-${m.monthIndex}`}
              cx={xFor(i)}
              cy={yFor(actual)}
              r={3.5}
              fill="#0f172a"
              stroke="#ffffff"
              strokeWidth={1.5}
            />
          );
        })}

        {months.map((m, i) => {
          const isFirst = i === 0;
          const isLast = i === months.length - 1;
          const isStep = (i + 1) % xTickStep === 0;
          if (!isFirst && !isLast && !isStep) return null;
          return (
            <text
              key={m.monthIndex}
              x={xFor(i)}
              y={height - 10}
              textAnchor={isFirst ? 'start' : isLast ? 'end' : 'middle'}
              className="text-[11px] font-mono fill-slate-500 tabular-nums"
            >
              {m.shortDateLabel}
            </text>
          );
        })}

        {hoverIdx !== null && hovered && hoveredVals && (
          <g>
            <line
              x1={xFor(hoverIdx)}
              x2={xFor(hoverIdx)}
              y1={pad.top}
              y2={pad.top + plotH}
              stroke="#475569"
              strokeWidth={1}
              strokeDasharray="2 2"
            />
            <circle
              cx={xFor(hoverIdx)}
              cy={yFor(hoveredVals.plan)}
              r={3.5}
              fill="#94a3b8"
              stroke="#ffffff"
              strokeWidth={1.5}
            />
            <circle
              cx={xFor(hoverIdx)}
              cy={yFor(hoveredVals.actual)}
              r={4.5}
              fill={hovered.isActual || hovered.hasOverride ? '#0f172a' : '#0f766e'}
              stroke="#ffffff"
              strokeWidth={2}
            />
          </g>
        )}

        {months.map((m, i) => {
          const colW = plotW / Math.max(1, months.length);
          return (
            <rect
              key={`hit-bva-${m.monthIndex}`}
              x={xFor(i) - colW / 2}
              y={pad.top}
              width={colW}
              height={plotH}
              fill="transparent"
              onMouseEnter={() => setHoverIdx(i)}
            />
          );
        })}
      </svg>

      {hoverIdx !== null && hovered && hoveredVals && (
        <div
          className="pointer-events-none absolute top-2 z-10 w-64 rounded-lg border border-slate-200 bg-white/95 p-3 shadow-sm backdrop-blur-xs text-xs"
          style={{
            left: hoverIdx > months.length * 0.65 ? undefined : '80px',
            right: hoverIdx > months.length * 0.65 ? '28px' : undefined,
          }}
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-1.5 mb-2">
            <span className="font-semibold text-slate-900">
              M{hovered.monthIndex} · {hovered.dateLabel}
            </span>
            <span className="font-mono text-[11px] text-slate-500">
              {hovered.isActual ? 'Actual' : hovered.hasOverride ? 'Edited' : 'Re-forecast'}
            </span>
          </div>
          {(() => {
            const diff = hoveredVals.actual - hoveredVals.plan;
            const pct = hoveredVals.plan !== 0 ? (diff / Math.abs(hoveredVals.plan)) * 100 : 0;
            const isFavorable = hoveredVals.lowerIsBetter ? diff <= 0 : diff >= 0;
            return (
              <div className="space-y-1 font-mono tabular-nums">
                <div className="flex justify-between">
                  <span className="font-sans text-slate-500">
                    {hovered.isActual ? 'Actual' : 'Re-forecast'}
                  </span>
                  <span className="font-semibold text-slate-900">
                    {formatCurrency(hoveredVals.actual)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="font-sans text-slate-500">Original Plan</span>
                  <span className="text-slate-600">{formatCurrency(hoveredVals.plan)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-100 pt-1 mt-1">
                  <span className="font-sans text-slate-600">Variance</span>
                  <span className={`font-semibold ${isFavorable ? 'text-green-700' : 'text-red-600'}`}>
                    {formatSignedCurrency(diff)} ({pct >= 0 ? '+' : ''}
                    {pct.toFixed(1)}%)
                  </span>
                </div>
                {hovered.override?.note && (
                  <div className="border-t border-slate-100 pt-1 mt-1 font-sans text-[11px] text-slate-600">
                    Note: {hovered.override.note}
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
};

interface WorkingCapitalChartProps {
  months: MonthlyProjection[];
}

export const WorkingCapitalChart: React.FC<WorkingCapitalChartProps> = ({ months }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 840;
  const height = 270;
  const pad = { top: 24, right: 24, bottom: 38, left: 68 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const { minVal, ticks, xFor, yFor, cashPath, arPath, apPath, defRevPath, cashArea } = useMemo(() => {
    const vals: number[] = [0];
    for (const m of months) {
      vals.push(
        m.endingCash,
        m.accountsReceivable || 0,
        m.accountsPayable || 0,
        m.deferredRevenue || 0
      );
    }
    const { min, max, ticks: t } = getNiceTicks(Math.min(...vals), Math.max(...vals), 5);
    const range = max - min || 1;
    const xFn = (i: number) =>
      pad.left + (months.length > 1 ? (i / (months.length - 1)) * plotW : plotW / 2);
    const yFn = (v: number) => pad.top + plotH - ((v - min) / range) * plotH;

    const toPath = (get: (m: MonthlyProjection) => number) =>
      months
        .map((m, i) => `${i === 0 ? 'M' : 'L'} ${xFn(i).toFixed(1)} ${yFn(get(m)).toFixed(1)}`)
        .join(' ');

    const cPath = toPath((m) => m.endingCash);
    const zeroY = yFn(Math.max(min, 0));
    const lastX = xFn(Math.max(0, months.length - 1)).toFixed(1);
    const firstX = xFn(0).toFixed(1);
    const area =
      months.length > 0 ? `${cPath} L ${lastX} ${zeroY.toFixed(1)} L ${firstX} ${zeroY.toFixed(1)} Z` : '';

    return {
      minVal: min,
      ticks: t,
      xFor: xFn,
      yFor: yFn,
      cashPath: cPath,
      arPath: toPath((m) => m.accountsReceivable || 0),
      apPath: toPath((m) => m.accountsPayable || 0),
      defRevPath: toPath((m) => m.deferredRevenue || 0),
      cashArea: area,
    };
  }, [months, plotW, plotH]);

  const stride = Math.max(1, Math.ceil(months.length / 8));
  const hovered = hoverIdx !== null ? months[hoverIdx] : null;

  return (
    <div className="relative w-full" onMouseLeave={() => setHoverIdx(null)}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto block select-none"
        role="img"
        aria-label="Working Capital Balance Sheet chart showing Ending Cash, Accounts Receivable, Accounts Payable, and Deferred Revenue"
      >
        <defs>
          <linearGradient id="wcCashFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0f766e" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#0f766e" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {ticks.map((tick) => {
          const y = yFor(tick);
          return (
            <g key={`wc-tick-${tick}`}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={y}
                y2={y}
                stroke={tick === 0 ? '#94a3b8' : '#e2e8f0'}
                strokeWidth={tick === 0 ? 1.2 : 1}
              />
              <text
                x={pad.left - 10}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-500 text-[11px] font-mono"
              >
                {formatCurrency(tick, true)}
              </text>
            </g>
          );
        })}

        {months.map((m, i) => {
          const show = i === 0 || i === months.length - 1 || i % stride === 0;
          if (!show) return null;
          return (
            <text
              key={`wc-x-${m.monthIndex}`}
              x={xFor(i)}
              y={height - 12}
              textAnchor="middle"
              className="fill-slate-500 text-[10px] font-mono"
            >
              {m.shortDateLabel}
            </text>
          );
        })}

        {minVal <= 0 && (
          <line
            x1={pad.left}
            x2={width - pad.right}
            y1={yFor(0)}
            y2={yFor(0)}
            stroke="#94a3b8"
            strokeDasharray="3 3"
          />
        )}

        {cashArea && <path d={cashArea} fill="url(#wcCashFill)" />}
        <path d={cashPath} fill="none" stroke="#0f766e" strokeWidth={2.4} />
        <path d={arPath} fill="none" stroke="#0284c7" strokeWidth={2} />
        <path d={defRevPath} fill="none" stroke="#4f46e5" strokeWidth={1.8} strokeDasharray="5 3" />
        <path d={apPath} fill="none" stroke="#d97706" strokeWidth={1.9} />

        {hoverIdx !== null && hovered && (
          <g>
            <line
              x1={xFor(hoverIdx)}
              x2={xFor(hoverIdx)}
              y1={pad.top}
              y2={pad.top + plotH}
              stroke="#64748b"
              strokeDasharray="3 3"
            />
            <circle cx={xFor(hoverIdx)} cy={yFor(hovered.endingCash)} r={4} fill="#0f766e" stroke="#fff" strokeWidth={1.5} />
            <circle cx={xFor(hoverIdx)} cy={yFor(hovered.accountsReceivable || 0)} r={3.5} fill="#0284c7" stroke="#fff" strokeWidth={1.5} />
            <circle cx={xFor(hoverIdx)} cy={yFor(hovered.deferredRevenue || 0)} r={3.5} fill="#4f46e5" stroke="#fff" strokeWidth={1.5} />
            <circle cx={xFor(hoverIdx)} cy={yFor(hovered.accountsPayable || 0)} r={3.5} fill="#d97706" stroke="#fff" strokeWidth={1.5} />
          </g>
        )}

        {months.map((m, i) => {
          const colW = plotW / Math.max(1, months.length);
          return (
            <rect
              key={`wc-hit-${m.monthIndex}`}
              x={xFor(i) - colW / 2}
              y={pad.top}
              width={colW}
              height={plotH}
              fill="transparent"
              onMouseEnter={() => setHoverIdx(i)}
            />
          );
        })}
      </svg>

      {hoverIdx !== null && hovered && (
        <div
          className="pointer-events-none absolute top-2 z-10 w-60 rounded-lg border border-slate-200 bg-white/95 p-3 shadow-sm backdrop-blur-xs text-xs"
          style={{
            left: hoverIdx > months.length * 0.65 ? undefined : '80px',
            right: hoverIdx > months.length * 0.65 ? '28px' : undefined,
          }}
        >
          <div className="font-semibold text-slate-900 border-b border-slate-100 pb-1 mb-1.5">
            M{hovered.monthIndex} · {hovered.dateLabel}
          </div>
          <div className="space-y-1 font-mono tabular-nums">
            <div className="flex justify-between">
              <span className="font-sans text-teal-800">Ending Cash</span>
              <span className="font-semibold text-slate-900">{formatCurrency(hovered.endingCash, true)}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-sans text-sky-700">Receivables (AR)</span>
              <span className="text-slate-800">{formatCurrency(hovered.accountsReceivable || 0, true)}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-sans text-indigo-700">Deferred Revenue</span>
              <span className="text-slate-800">{formatCurrency(hovered.deferredRevenue || 0, true)}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-sans text-amber-700">Payables (AP)</span>
              <span className="text-slate-800">{formatCurrency(hovered.accountsPayable || 0, true)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface CohortRetentionCurveChartProps {
  curve: CohortCurvePoint[];
  segmentedEnabled: boolean;
}

export const CohortRetentionCurveChart: React.FC<CohortRetentionCurveChartProps> = ({
  curve,
  segmentedEnabled,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 840;
  const height = 240;
  const pad = { top: 20, right: 24, bottom: 34, left: 52 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const { minPct, maxPct, ticks, xFor, yFor, paths } = useMemo(() => {
    const vals: number[] = [100, 60];
    for (const p of curve) {
      vals.push(p.blendedLogoPct, p.blendedNdrPct, p.benchmarkLogoPct);
      if (segmentedEnabled) {
        vals.push(p.selfServeLogoPct, p.enterpriseLogoPct);
      }
    }
    const min = Math.max(0, Math.floor((Math.min(...vals) - 5) / 10) * 10);
    const max = Math.ceil((Math.max(...vals) + 5) / 10) * 10;
    const step = max - min > 60 ? 20 : 10;
    const t: number[] = [];
    for (let v = min; v <= max + 0.1; v += step) t.push(v);

    const range = max - min || 1;
    const xFn = (i: number) =>
      pad.left + (curve.length > 1 ? (i / (curve.length - 1)) * plotW : plotW / 2);
    const yFn = (v: number) => pad.top + plotH - ((v - min) / range) * plotH;

    const toPath = (get: (p: CohortCurvePoint) => number) =>
      curve
        .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xFn(i).toFixed(1)} ${yFn(get(p)).toFixed(1)}`)
        .join(' ');

    return {
      minPct: min,
      maxPct: max,
      ticks: t,
      xFor: xFn,
      yFor: yFn,
      paths: {
        ndr: toPath((p) => p.blendedNdrPct),
        logo: toPath((p) => p.blendedLogoPct),
        selfServe: toPath((p) => p.selfServeLogoPct),
        enterprise: toPath((p) => p.enterpriseLogoPct),
        benchmark: toPath((p) => p.benchmarkLogoPct),
      },
    };
  }, [curve, segmentedEnabled, plotW, plotH]);

  const hovered = hoverIdx !== null ? curve[hoverIdx] : null;

  return (
    <div className="relative w-full" onMouseLeave={() => setHoverIdx(null)}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto block select-none"
        role="img"
        aria-label="Cohort retention and logo churn curves over months 0 through 11"
      >
        {ticks.map((tick) => {
          const y = yFor(tick);
          return (
            <g key={`coh-tick-${tick}`}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={y}
                y2={y}
                stroke={tick === 100 ? '#94a3b8' : '#e2e8f0'}
                strokeDasharray={tick === 100 ? '4 2' : undefined}
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-500 text-[10px] font-mono"
              >
                {tick}%
              </text>
            </g>
          );
        })}

        {curve.map((p, i) => (
          <text
            key={`coh-x-${p.ageMonth}`}
            x={xFor(i)}
            y={height - 10}
            textAnchor="middle"
            className="fill-slate-500 text-[10px] font-mono"
          >
            {p.label}
          </text>
        ))}

        {/* Benchmark line */}
        <path
          d={paths.benchmark}
          fill="none"
          stroke="#94a3b8"
          strokeWidth={1.6}
          strokeDasharray="5 4"
        />

        {segmentedEnabled && (
          <>
            <path d={paths.enterprise} fill="none" stroke="#6366f1" strokeWidth={1.8} />
            <path d={paths.selfServe} fill="none" stroke="#d97706" strokeWidth={1.8} />
          </>
        )}

        <path d={paths.logo} fill="none" stroke="#0284c7" strokeWidth={2.2} />
        <path d={paths.ndr} fill="none" stroke="#0f766e" strokeWidth={2.5} />

        {hoverIdx !== null && hovered && minPct <= maxPct && (
          <g>
            <line
              x1={xFor(hoverIdx)}
              x2={xFor(hoverIdx)}
              y1={pad.top}
              y2={pad.top + plotH}
              stroke="#64748b"
              strokeDasharray="3 3"
            />
            <circle cx={xFor(hoverIdx)} cy={yFor(hovered.blendedNdrPct)} r={4} fill="#0f766e" stroke="#fff" strokeWidth={1.5} />
            <circle cx={xFor(hoverIdx)} cy={yFor(hovered.blendedLogoPct)} r={3.5} fill="#0284c7" stroke="#fff" strokeWidth={1.5} />
          </g>
        )}

        {curve.map((p, i) => {
          const colW = plotW / Math.max(1, curve.length);
          return (
            <rect
              key={`coh-hit-${p.ageMonth}`}
              x={xFor(i) - colW / 2}
              y={pad.top}
              width={colW}
              height={plotH}
              fill="transparent"
              onMouseEnter={() => setHoverIdx(i)}
            />
          );
        })}
      </svg>

      {hoverIdx !== null && hovered && (
        <div
          className="pointer-events-none absolute top-2 z-10 w-56 rounded-lg border border-slate-200 bg-white/95 p-2.5 shadow-sm backdrop-blur-xs text-xs"
          style={{
            left: hoverIdx > curve.length * 0.6 ? undefined : '64px',
            right: hoverIdx > curve.length * 0.6 ? '28px' : undefined,
          }}
        >
          <div className="font-semibold text-slate-900 border-b border-slate-100 pb-1 mb-1">
            Tenure {hovered.label}
          </div>
          <div className="space-y-0.5 font-mono tabular-nums text-[11px]">
            <div className="flex justify-between">
              <span className="font-sans text-teal-800">Blended NDR</span>
              <span className="font-semibold text-slate-900">{hovered.blendedNdrPct.toFixed(1)}%</span>
            </div>
            <div className="flex justify-between">
              <span className="font-sans text-sky-700">Blended Logo</span>
              <span className="text-slate-800">{hovered.blendedLogoPct.toFixed(1)}%</span>
            </div>
            {segmentedEnabled && (
              <>
                <div className="flex justify-between">
                  <span className="font-sans text-indigo-700">Enterprise Logo</span>
                  <span className="text-slate-800">{hovered.enterpriseLogoPct.toFixed(1)}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-sans text-amber-700">Self-Serve Logo</span>
                  <span className="text-slate-800">{hovered.selfServeLogoPct.toFixed(1)}%</span>
                </div>
              </>
            )}
            <div className="flex justify-between border-t border-slate-100 pt-0.5 mt-0.5 text-slate-500">
              <span className="font-sans">Benchmark Logo</span>
              <span>{hovered.benchmarkLogoPct.toFixed(1)}%</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};





