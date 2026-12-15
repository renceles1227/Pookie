/**
 * HIDDEN DEVELOPER NOTE — How to edit the relationship start date in code:
 * 1. Change `DEFAULT_START_DATE` below (format: 'YYYY-MM-DD', e.g., '2026-07-13').
 * 2. Also update `"startDate"` inside `/src/data/keepsake.json` so the initial
 *    bundled keepsake state matches your desired anniversary date.
 * 3. While running locally / in AI Studio dev preview, you can also change the
 *    date directly from the "Edit Keepsake" drawer without touching code.
 */
export const DEFAULT_START_DATE = '2026-07-13';

export interface TogetherDuration {
  isFuture: boolean;
  years: number;
  months: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalDays: number;
  formattedStartDate: string;
}

export function isEditableEnvironment(): boolean {
  if (!import.meta.env.DEV) {
    return false;
  }
  if (typeof window !== 'undefined' && window.location.hostname.startsWith('ais-pre-')) {
    return false;
  }
  return true;
}

export function resolveAssetUrl(url: string): string {
  if (!url) return '';
  if (url.startsWith('/src/assets/') || url.startsWith('/assets/')) {
    return `.${url}`;
  }
  return url;
}

export function parseLocalDate(dateStr: string): Date {
  const effectiveStr = dateStr || DEFAULT_START_DATE;
  const parts = effectiveStr.split('-').map((n) => Number.parseInt(n, 10));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return new Date(2026, 6, 13, 0, 0, 0);
  }
  return new Date(parts[0], parts[1] - 1, parts[2], 0, 0, 0);
}

export function calculateTogetherDuration(startDateStr: string, now: Date): TogetherDuration {
  const start = parseLocalDate(startDateStr);
  const formattedStartDate = start.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const isFuture = now.getTime() < start.getTime();
  const earlier = isFuture ? now : start;
  const later = isFuture ? start : now;

  let years = later.getFullYear() - earlier.getFullYear();
  let months = later.getMonth() - earlier.getMonth();
  let days = later.getDate() - earlier.getDate();
  let hours = later.getHours() - earlier.getHours();
  let minutes = later.getMinutes() - earlier.getMinutes();
  let seconds = later.getSeconds() - earlier.getSeconds();

  if (seconds < 0) {
    seconds += 60;
    minutes -= 1;
  }
  if (minutes < 0) {
    minutes += 60;
    hours -= 1;
  }
  if (hours < 0) {
    hours += 24;
    days -= 1;
  }
  if (days < 0) {
    const prevMonthLastDay = new Date(later.getFullYear(), later.getMonth(), 0).getDate();
    days += prevMonthLastDay;
    months -= 1;
  }
  if (months < 0) {
    months += 12;
    years -= 1;
  }

  const diffMs = Math.abs(later.getTime() - earlier.getTime());
  const totalDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  return {
    isFuture,
    years: Math.max(0, years),
    months: Math.max(0, months),
    days: Math.max(0, days),
    hours: Math.max(0, hours),
    minutes: Math.max(0, minutes),
    seconds: Math.max(0, seconds),
    totalDays,
    formattedStartDate,
  };
}
