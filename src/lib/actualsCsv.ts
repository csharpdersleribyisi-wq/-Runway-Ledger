import { MonthOverride, MonthlyProjection } from '../types/model';

export interface ParsedActualRow {
  monthIndex: number;
  dateLabel: string;
  endingMrr?: number;
  totalOpex?: number;
  endingCash?: number;
  note?: string;
  planMrr: number;
  planOpex: number;
  planCash: number;
  mrrVariance: number | null;
  opexVariance: number | null;
  cashVariance: number | null;
}

export interface ActualsCsvParseResult {
  rows: ParsedActualRow[];
  detectedColumns: string[];
  warnings: string[];
  suggestedOverrides: Record<number, MonthOverride>;
  avgMrrVariance: number | null;
  avgCashVariance: number | null;
  impliedMonthlyGrowthPct: number | null;
}

function splitDelimitedLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseNumberCell(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed === '-' || trimmed === '—') return undefined;
  const isParenNegative = trimmed.startsWith('(') && trimmed.endsWith(')');
  const cleaned = trimmed.replace(/[$,\s()]/g, '');
  if (!cleaned) return undefined;
  const val = Number(cleaned);
  if (!Number.isFinite(val)) return undefined;
  return isParenNegative ? -val : val;
}

function resolveMonthIndex(
  rawMonth: string | undefined,
  fallbackIndex: number,
  months: MonthlyProjection[]
): number | null {
  const maxMonth = months.length;
  if (!rawMonth || !rawMonth.trim()) {
    return fallbackIndex <= maxMonth ? fallbackIndex : null;
  }
  const token = rawMonth.trim();

  // Handle "M1", "M03", "1", "3"
  const mNumMatch = token.match(/^m?\s*(\d{1,2})$/i);
  if (mNumMatch) {
    const idx = Number(mNumMatch[1]);
    return idx >= 1 && idx <= maxMonth ? idx : null;
  }

  // Handle date label match against model months ("Jan 2027", "2027-01", "Jan '27")
  const norm = token.toLowerCase().replace(/['"]/g, '');
  for (const m of months) {
    if (
      m.dateLabel.toLowerCase() === norm ||
      m.shortDateLabel.toLowerCase().replace(/'/g, '') === norm
    ) {
      return m.monthIndex;
    }
  }

  // Handle YYYY-MM or MM/YYYY
  const isoMatch = norm.match(/^(\d{4})[-/](\d{1,2})/);
  if (isoMatch) {
    const yr = Number(isoMatch[1]);
    const mo = Number(isoMatch[2]);
    const found = months.find((m) => {
      const d = m.dateLabel.toLowerCase();
      const monthNames = [
        'jan',
        'feb',
        'mar',
        'apr',
        'may',
        'jun',
        'jul',
        'aug',
        'sep',
        'oct',
        'nov',
        'dec',
      ];
      return d.includes(String(yr)) && d.startsWith(monthNames[mo - 1] || '___');
    });
    if (found) return found.monthIndex;
  }

  return fallbackIndex <= maxMonth ? fallbackIndex : null;
}

export function buildSampleActualsCsv(months: MonthlyProjection[]): string {
  const sampleMonths = months.slice(0, 4);
  const lines = ['Month,Ending MRR,Total OpEx,Ending Cash,Note'];
  const factors = [
    { mrr: 1.03, opex: 0.97, note: 'Strong Jan close' },
    { mrr: 1.06, opex: 1.02, note: 'Annual contract upsell' },
    { mrr: 1.04, opex: 0.99, note: 'Delayed contractor invoice' },
    { mrr: 1.08, opex: 1.01, note: 'Q2 outbound ramp' },
  ];
  sampleMonths.forEach((m, idx) => {
    const f = factors[idx] || { mrr: 1.02, opex: 1, note: 'Closed month' };
    const mrr = Math.round(m.baselineEndingMrr * f.mrr);
    const opex = Math.round(m.totalOpex * f.opex);
    const cash = Math.round(m.baselineEndingCash + (mrr - m.baselineEndingMrr) * 1.4 - (opex - m.totalOpex));
    lines.push(`${m.dateLabel},${mrr},${opex},${cash},${f.note}`);
  });
  return lines.join('\n');
}

export function parseActualsCsv(
  rawText: string,
  baselineMonths: MonthlyProjection[],
  startingMrr: number
): ActualsCsvParseResult {
  const rawLines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  if (rawLines.length === 0) {
    return {
      rows: [],
      detectedColumns: [],
      warnings: [],
      suggestedOverrides: {},
      avgMrrVariance: null,
      avgCashVariance: null,
      impliedMonthlyGrowthPct: null,
    };
  }

  const firstLine = rawLines[0];
  const delimiter = firstLine.includes('\t')
    ? '\t'
    : firstLine.includes(';')
    ? ';'
    : ',';

  const firstCells = splitDelimitedLine(firstLine, delimiter);
  const looksLikeHeader = firstCells.some((c) =>
    /month|date|mrr|rev|opex|exp|cash|bal|note|status/i.test(c)
  );

  const headers = looksLikeHeader
    ? firstCells.map((h) => h.toLowerCase())
    : ['month', 'ending mrr', 'total opex', 'ending cash', 'note'];
  const dataLines = looksLikeHeader ? rawLines.slice(1) : rawLines;

  const findCol = (patterns: RegExp[]): number =>
    headers.findIndex((h) => patterns.some((p) => p.test(h)));

  const monthCol = findCol([/^month\s*#?$/, /^m$/, /^date$/, /period/, /month/]);
  const mrrCol = findCol([/ending\s*mrr/, /^mrr$/, /revenue/, /mrr/]);
  const opexCol = findCol([/total\s*opex/, /^opex$/, /expenses?/, /spend/]);
  const cashCol = findCol([/ending\s*cash/, /^cash$/, /bank/, /balance/]);
  const noteCol = findCol([/note/, /memo/, /comment/]);

  const warnings: string[] = [];
  if (mrrCol === -1 && opexCol === -1 && cashCol === -1) {
    warnings.push(
      'Could not detect MRR, OpEx, or Cash columns. Include headers like "Month, Ending MRR, Total OpEx, Ending Cash".'
    );
  }

  const parsedMap = new Map<number, ParsedActualRow>();

  dataLines.forEach((line, idx) => {
    const cells = splitDelimitedLine(line, delimiter);
    const rawMonth = monthCol >= 0 ? cells[monthCol] : undefined;
    const mIdx = resolveMonthIndex(rawMonth, idx + 1, baselineMonths);
    if (!mIdx) {
      warnings.push(`Row ${idx + 1} skipped (month outside 1–${baselineMonths.length} horizon).`);
      return;
    }

    const plan = baselineMonths[mIdx - 1];
    if (!plan) return;

    const endingMrr = mrrCol >= 0 ? parseNumberCell(cells[mrrCol]) : undefined;
    const totalOpex = opexCol >= 0 ? parseNumberCell(cells[opexCol]) : undefined;
    const endingCash = cashCol >= 0 ? parseNumberCell(cells[cashCol]) : undefined;
    const note = noteCol >= 0 && cells[noteCol] ? cells[noteCol] : undefined;

    if (endingMrr === undefined && totalOpex === undefined && endingCash === undefined) {
      return;
    }

    parsedMap.set(mIdx, {
      monthIndex: mIdx,
      dateLabel: plan.dateLabel,
      endingMrr,
      totalOpex,
      endingCash,
      note,
      planMrr: plan.baselineEndingMrr,
      planOpex: plan.totalOpex,
      planCash: plan.baselineEndingCash,
      mrrVariance: endingMrr !== undefined ? endingMrr - plan.baselineEndingMrr : null,
      opexVariance: totalOpex !== undefined ? totalOpex - plan.totalOpex : null,
      cashVariance: endingCash !== undefined ? endingCash - plan.baselineEndingCash : null,
    });
  });

  const rows = Array.from(parsedMap.values()).sort((a, b) => a.monthIndex - b.monthIndex);
  const suggestedOverrides: Record<number, MonthOverride> = {};
  for (const r of rows) {
    suggestedOverrides[r.monthIndex] = {
      isActual: true,
      ...(r.endingMrr !== undefined ? { endingMrr: Math.round(r.endingMrr) } : {}),
      ...(r.totalOpex !== undefined ? { totalOpex: Math.round(r.totalOpex) } : {}),
      ...(r.endingCash !== undefined ? { endingCash: Math.round(r.endingCash) } : {}),
      ...(r.note ? { note: r.note } : {}),
    };
  }

  const mrrVars = rows.map((r) => r.mrrVariance).filter((v): v is number => v !== null);
  const cashVars = rows.map((r) => r.cashVariance).filter((v): v is number => v !== null);

  const avgMrrVariance =
    mrrVars.length > 0 ? mrrVars.reduce((a, b) => a + b, 0) / mrrVars.length : null;
  const avgCashVariance =
    cashVars.length > 0 ? cashVars.reduce((a, b) => a + b, 0) / cashVars.length : null;

  // Estimate trailing monthly net MRR growth from imported actuals
  let impliedMonthlyGrowthPct: number | null = null;
  const mrrRows = rows.filter((r) => r.endingMrr !== undefined);
  if (mrrRows.length >= 2) {
    const first = mrrRows[0];
    const last = mrrRows[mrrRows.length - 1];
    const span = last.monthIndex - first.monthIndex;
    if (span > 0 && (first.endingMrr || 0) > 0 && (last.endingMrr || 0) > 0) {
      impliedMonthlyGrowthPct =
        (Math.pow(last.endingMrr! / first.endingMrr!, 1 / span) - 1) * 100;
    }
  } else if (mrrRows.length === 1 && startingMrr > 0 && mrrRows[0].endingMrr !== undefined) {
    impliedMonthlyGrowthPct =
      (Math.pow(mrrRows[0].endingMrr / startingMrr, 1 / mrrRows[0].monthIndex) - 1) * 100;
  }

  return {
    rows,
    detectedColumns: firstCells,
    warnings,
    suggestedOverrides,
    avgMrrVariance,
    avgCashVariance,
    impliedMonthlyGrowthPct,
  };
}
