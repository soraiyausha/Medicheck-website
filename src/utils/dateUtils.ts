import { DateFormatPreference, ExpiryCategory } from '../types/medicine';

const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function parseDateSafe(dateStr?: string | null): Date | null {
  if (!dateStr || dateStr === 'Not detected') return null;
  const trimmed = dateStr.trim();

  // ISO YYYY-MM-DD
  const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(trimmed);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    const d = new Date(year, month, day);
    if (!Number.isNaN(d.getTime())) return d;
  }

  // YYYY-MM -> last day of that month
  const ymMatch = /^(\d{4})-(\d{1,2})$/.exec(trimmed);
  if (ymMatch) {
    const year = Number(ymMatch[1]);
    const month = Number(ymMatch[2]);
    const d = new Date(year, month, 0);
    if (!Number.isNaN(d.getTime())) return d;
  }

  // MM/YYYY -> last day of that month
  const myMatch = /^(\d{1,2})\/(\d{4})$/.exec(trimmed);
  if (myMatch) {
    const month = Number(myMatch[1]);
    const year = Number(myMatch[2]);
    const d = new Date(year, month, 0);
    if (!Number.isNaN(d.getTime())) return d;
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
}

export function getTodayMidnight(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export function getDaysUntilExpiry(expDateStr?: string | null): number | null {
  const expDate = parseDateSafe(expDateStr);
  if (!expDate) return null;
  const today = getTodayMidnight();
  const diffMs = expDate.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function getExpiryCategory(expDateStr?: string | null): ExpiryCategory {
  const days = getDaysUntilExpiry(expDateStr);
  if (days === null) return 'unknown';
  if (days < 0) return 'expired';
  if (days <= 7) return 'expiring_7';
  if (days <= 30) return 'expiring_30';
  if (days <= 90) return 'expiring_90';
  return 'valid';
}

export function isExpiringSoonCategory(cat: ExpiryCategory): boolean {
  return cat === 'expiring_7' || cat === 'expiring_30' || cat === 'expiring_90';
}

export function formatDisplayDate(
  dateStr: string | undefined | null,
  format: DateFormatPreference = 'DD MMM YYYY'
): string {
  if (!dateStr || dateStr === 'Not detected') return 'Not detected';
  const d = parseDateSafe(dateStr);
  if (!d) return dateStr;

  const day = String(d.getDate()).padStart(2, '0');
  const monthNum = String(d.getMonth() + 1).padStart(2, '0');
  const monthShort = MONTHS_SHORT[d.getMonth()];
  const year = d.getFullYear();

  if (format === 'YYYY-MM-DD') {
    return `${year}-${monthNum}-${day}`;
  }
  if (format === 'MM/DD/YYYY') {
    return `${monthNum}/${day}/${year}`;
  }
  return `${day} ${monthShort} ${year}`;
}

export function formatLongDate(dateStr: string | undefined | null): string {
  if (!dateStr || dateStr === 'Not detected') return 'Not detected';
  const d = parseDateSafe(dateStr);
  if (!d) return dateStr;
  return `${d.getDate()} ${MONTHS_LONG[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatRelativeDays(days: number | null): string {
  if (days === null) return 'No expiry date';
  if (days < 0) {
    const abs = Math.abs(days);
    return abs === 1 ? 'Expired 1 day ago' : `Expired ${abs} days ago`;
  }
  if (days === 0) return 'Expires today';
  if (days === 1) return '1 day remaining';
  return `${days} days remaining`;
}

export function formatTimestamp(isoStr: string, format: DateFormatPreference = 'DD MMM YYYY'): string {
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return isoStr;
  const datePart = formatDisplayDate(
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
    format
  );
  const hours = String(d.getHours()).padStart(2, '0');
  const mins = String(d.getMinutes()).padStart(2, '0');
  return `${datePart} · ${hours}:${mins}`;
}
