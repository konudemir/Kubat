/** Date helpers. "Day" strings are local-time ISO dates: 'YYYY-MM-DD'. Labels follow the app language. */
import { currentLang, t } from './i18n';

const pad = (n: number) => String(n).padStart(2, '0');

export function toDay(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Parse 'YYYY-MM-DD' as a LOCAL date (midnight). */
export function fromDay(day: string): Date {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function addDays(day: string, n: number): string {
  const d = fromDay(day);
  d.setDate(d.getDate() + n);
  return toDay(d);
}

export function today(): string {
  return toDay(new Date());
}

/** Monday-based start of week for a day. */
export function startOfWeek(day: string): string {
  const d = fromDay(day);
  const dow = (d.getDay() + 6) % 7; // Mon=0
  d.setDate(d.getDate() - dow);
  return toDay(d);
}

export function daysBetween(a: string, b: string): number {
  return Math.round((fromDay(b).getTime() - fromDay(a).getTime()) / 86_400_000);
}

/** List of days from start to end inclusive. */
export function dayRange(start: string, end: string): string[] {
  const out: string[] = [];
  for (let d = start; d <= end; d = addDays(d, 1)) out.push(d);
  return out;
}

const NAMES = {
  en: {
    dow: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    mon: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    monLong: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    dowLong: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  },
  tr: {
    dow: ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'],
    mon: ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'],
    monLong: ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'],
    dowLong: ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'],
  },
};
const names = () => NAMES[currentLang()];
const DOW = { get: (i: number) => names().dow[i] ?? '' };
const MON = { get: (i: number) => names().mon[i] ?? '' };

/** Short month name ("Nov" / "Kas"). */
export function monthName(m: number): string {
  return MON.get(m);
}
/** Full month name ("November" / "Kasım"). */
export function monthNameLong(m: number): string {
  return names().monLong[m] ?? '';
}
/** Short weekday, 0 = Sunday ("Mon" / "Pzt"). */
export function dowShort(d: number): string {
  return DOW.get(d);
}
/** One-letter weekday headers, Monday first ("M T W T F S S" / "P S Ç P C C P"). */
export function weekdayInitials(): string[] {
  return currentLang() === 'tr' ? ['P', 'S', 'Ç', 'P', 'C', 'C', 'P'] : ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
}
/** Full weekday, 0 = Sunday ("Monday" / "Pazartesi"). */
export function dowLong(d: number): string {
  return names().dowLong[d] ?? '';
}

/** "Today", "Yesterday", "Tomorrow" or "Mon 18 Nov". */
export function formatDayLabel(day: string, ref: string = today()): string {
  const diff = daysBetween(ref, day);
  if (diff === 0) return t('Today');
  if (diff === -1) return t('Yesterday');
  if (diff === 1) return t('Tomorrow');
  const d = fromDay(day);
  const base = `${DOW.get(d.getDay())} ${d.getDate()} ${MON.get(d.getMonth())}`;
  return d.getFullYear() === fromDay(ref).getFullYear() ? base : `${base} ${d.getFullYear()}`;
}

/** "18 Nov" */
export function formatShortDate(dateOrIso: Date | string): string {
  const d = typeof dateOrIso === 'string' ? new Date(dateOrIso) : dateOrIso;
  return `${d.getDate()} ${MON.get(d.getMonth())}`;
}

/** "Mon 18 Nov, 07:42" */
export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return `${DOW.get(d.getDay())} ${d.getDate()} ${MON.get(d.getMonth())}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** "07:42" (24 h, both languages). */
export function formatTime(dateOrIso: Date | string | number): string {
  const d = new Date(dateOrIso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Seconds -> "1:02:03" or "2:03". */
export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
}

/** Seconds -> "1h 05m" / "42m". */
export function formatDurationShort(totalSeconds: number): string {
  const m = Math.round(totalSeconds / 60);
  const h = Math.floor(m / 60);
  return h > 0 ? t('{h}h {m}m', { h, m: pad(m % 60) }) : t('{m}m', { m });
}

/** 6x7 month grid of day strings (null = outside month), Monday first. */
export function monthGrid(year: number, month: number): (string | null)[][] {
  const first = new Date(year, month, 1);
  const lead = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (string | null)[] = [];
  for (let i = 0; i < lead; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(toDay(new Date(year, month, d)));
  while (cells.length % 7) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

/** ms until the next local midnight (+1 s). */
export function msUntilMidnight(now: Date = new Date()): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
  return next.getTime() - now.getTime();
}
