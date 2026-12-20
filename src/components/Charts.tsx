import React, { useMemo, useState } from 'react';
import { MonthlyProjection } from '../types/model';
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

  const xTickStep = months.length <= 24 ? 3 : 6;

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
  const xTickStep = months.length <= 24 ? 3 : 6;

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
  const xTickStep = months.length <= 24 ? 3 : 6;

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
  const xTickStep = baseMonths.length <= 24 ? 3 : 6;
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

