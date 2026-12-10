export interface ExpirationStatusInfo {
  ymd: string | null;
  daysLeft: number | null;
  status: 'none' | 'expired' | 'expiring_soon' | 'valid';
  badgeText: string;
  badgeClassName: string;
}

export function extractYmd(value?: string | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  const match = trimmed.match(/^(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  const y = parsed.getUTCFullYear();
  const m = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const d = String(parsed.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatYmdDisplay(value?: string | null): string {
  const ymd = extractYmd(value);
  if (!ymd) return 'N/A';
  const [y, m, d] = ymd.split('-');
  return `${d}/${m}/${y}`;
}

export function getTodayLocalYmd(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function diffCalendarDaysFromToday(ymd: string): number {
  const today = getTodayLocalYmd();
  const [ty, tm, td] = ymd.split('-').map(Number);
  const [by, bm, bd] = today.split('-').map(Number);
  const targetUtc = Date.UTC(ty, tm - 1, td);
  const baseUtc = Date.UTC(by, bm - 1, bd);
  return Math.round((targetUtc - baseUtc) / (1000 * 60 * 60 * 24));
}

export function getExpirationStatus(
  value?: string | null,
  emptyLabel = 'Sin fecha',
): ExpirationStatusInfo {
  const ymd = extractYmd(value);
  if (!ymd) {
    return {
      ymd: null,
      daysLeft: null,
      status: 'none',
      badgeText: emptyLabel,
      badgeClassName: 'bg-gray-100 text-gray-600',
    };
  }

  const daysLeft = diffCalendarDaysFromToday(ymd);

  if (daysLeft < 0) {
    const abs = Math.abs(daysLeft);
    return {
      ymd,
      daysLeft,
      status: 'expired',
      badgeText: `Vencido hace ${abs} ${abs === 1 ? 'día' : 'días'}`,
      badgeClassName: 'bg-red-100 text-red-800',
    };
  }

  if (daysLeft === 0) {
    return {
      ymd,
      daysLeft,
      status: 'expiring_soon',
      badgeText: 'Vence hoy',
      badgeClassName: 'bg-amber-100 text-amber-800',
    };
  }

  if (daysLeft <= 7) {
    return {
      ymd,
      daysLeft,
      status: 'expiring_soon',
      badgeText: `Vence en ${daysLeft} ${daysLeft === 1 ? 'día' : 'días'}`,
      badgeClassName: 'bg-amber-100 text-amber-800',
    };
  }

  return {
    ymd,
    daysLeft,
    status: 'valid',
    badgeText: `Vigente (${daysLeft} días)`,
    badgeClassName: 'bg-green-100 text-green-800',
  };
}
