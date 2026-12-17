export function formatCurrency(value: number, compact = false): string {
  if (!Number.isFinite(value)) return '—';
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';

  if (compact) {
    if (abs >= 1_000_000) {
      return `${sign}$${(abs / 1_000_000).toFixed(abs >= 10_000_000 ? 1 : 2)}M`;
    }
    if (abs >= 1_000) {
      return `${sign}$${(abs / 1_000).toFixed(abs >= 100_000 ? 0 : 1)}k`;
    }
  }

  return `${sign}$${Math.round(abs).toLocaleString('en-US')}`;
}

export function formatSignedCurrency(value: number, compact = false): string {
  if (!Number.isFinite(value)) return '—';
  if (Math.abs(value) < 0.5) return '$0';
  const prefix = value > 0 ? '+' : '';
  return `${prefix}${formatCurrency(value, compact)}`;
}

export function formatPercent(value: number, decimals = 1): string {
  if (!Number.isFinite(value)) return '—';
  return `${value.toFixed(decimals)}%`;
}

export function formatMonthYear(startYear: number, startMonth: number, offsetZeroBased: number): {
  full: string;
  short: string;
} {
  const totalMonths = startYear * 12 + (startMonth - 1) + offsetZeroBased;
  const year = Math.floor(totalMonths / 12);
  const monthIdx = totalMonths % 12;
  const monthNames = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const mName = monthNames[monthIdx];
  return {
    full: `${mName} ${year}`,
    short: `${mName} '${String(year).slice(-2)}`,
  };
}
