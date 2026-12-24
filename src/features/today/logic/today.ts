import { addDays, startOfWeek, toDay } from '@/lib/dates';
import { t } from '@/lib/i18n';
import { cmp } from '@/lib/order';

/** "Good morning" / "Good afternoon" / "Good evening" / "Good night" for an hour 0-23. */
export function greeting(hour: number): string {
  if (hour < 5) return t('Good night');
  if (hour < 12) return t('Good morning');
  if (hour < 18) return t('Good afternoon');
  return t('Good evening');
}

/**
 * Friendly first name: explicit name (first word), else from the e-mail. E-mails
 * like "konu.demir@x" are surname.name, so the LAST part is used ("Demir"),
 * never the surname (owner's rule, 2026-11-23).
 */
export function displayName(name: string | null | undefined, email: string | null | undefined): string {
  const n = (name ?? '').trim();
  if (n) return n.split(/\s+/)[0];
  const local = (email ?? '').split('@')[0] ?? '';
  const parts = local.split(/[._\-+0-9]+/).filter((p) => p.length > 0);
  const first = parts[parts.length - 1] ?? '';
  if (!first) return '';
  return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
}

/** One or two initials for the avatar ("Demir Konu" -> "DK", "demir" -> "D"). */
export function initials(name: string | null | undefined, email?: string | null): string {
  const n = (name ?? '').trim();
  if (n) {
    const parts = n.split(/\s+/).filter(Boolean);
    return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '')).toUpperCase();
  }
  const d = displayName(null, email);
  return d ? d[0].toUpperCase() : '?';
}

/** The 7 days (Mon–Sun) of the week containing `day`. */
export function weekDays(day: string): string[] {
  const start = startOfWeek(day);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/**
 * Days that count as "logged": food with calories was logged that day.
 * Water, weigh-ins or workouts alone don't make a day logged, and neither do
 * empty meals (0 kcal). Used for the streak, the week-strip dots and
 * Profile → Days logged.
 */
export function foodLoggedDays(items: readonly { date: string; calories: number | string | null }[]): Set<string> {
  const kcal = new Map<string, number>();
  for (const i of items) kcal.set(i.date, (kcal.get(i.date) ?? 0) + (Number(i.calories) || 0));
  const out = new Set<string>();
  for (const [d, k] of kcal) if (k > 0) out.add(d);
  return out;
}

/**
 * Consecutive logged days (see foodLoggedDays), ending today. If today has nothing yet the
 * streak is still alive and counts back from yesterday.
 */
export function computeStreak(logged: ReadonlySet<string>, ref: string): number {
  let d = logged.has(ref) ? ref : addDays(ref, -1);
  let n = 0;
  while (logged.has(d)) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

/** Local day ('YYYY-MM-DD') of an ISO timestamp. */
export function dayOfIso(iso: string): string {
  return toDay(new Date(iso));
}

/** Set of days that have any log in the given sources. */
export function loggedDaySet(sources: { dates?: readonly string[]; isoTimes?: readonly string[] }[]): Set<string> {
  const out = new Set<string>();
  for (const s of sources) {
    for (const d of s.dates ?? []) out.add(d);
    for (const tv of s.isoTimes ?? []) out.add(dayOfIso(tv));
  }
  return out;
}

/**
 * Template to suggest next: rotates through routines by picking the one used
 * least recently (never-used first, then by position).
 */
export function suggestTemplate<T extends { last_used_at: string | null; position: number }>(templates: readonly T[]): T | null {
  if (!templates.length) return null;
  return [...templates].sort((a, b) => {
    if (!a.last_used_at && b.last_used_at) return -1;
    if (a.last_used_at && !b.last_used_at) return 1;
    if (a.last_used_at && b.last_used_at && a.last_used_at !== b.last_used_at) return cmp(a.last_used_at, b.last_used_at);
    return a.position - b.position;
  })[0];
}

/**
 * Meal to offer for "Repeat last meal": the most recent entry logged to this
 * slot (yesterday's breakfast at breakfast time), else the most recent entry
 * of any slot. Entries already logged on `day` are skipped so a tap doesn't
 * just duplicate what's already there.
 */
export function pickRepeatMeal<E extends { id: string; slot: string; date: string; logged_at: string }>(entries: readonly E[], slot: string, day: string): E | null {
  const older = entries.filter((e) => e.date !== day).sort((a, b) => cmp(b.logged_at, a.logged_at));
  return older.find((e) => e.slot === slot) ?? older[0] ?? null;
}
