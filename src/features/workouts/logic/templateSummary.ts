/**
 * Template card summary (pure, tested):
 * "6 exercises · ~50 min · last done 3 days ago".
 */
import { daysBetween, toDay } from '@/lib/dates';
import { t, tp } from '@/lib/i18n';

/** Seconds of work per set (setup + reps). */
export const WORK_SECONDS_PER_SET = 45;

export type TemplateExerciseLite = { sets: unknown; rest_seconds: number | null };

const setCount = (sets: unknown) => (Array.isArray(sets) ? sets.length : 0);

/**
 * Estimated minutes: every set takes ~45 s plus the exercise's rest (or the
 * default rest) after it, except after the very last set. Rounded to 5 min.
 */
export function estimateMinutes(rows: readonly TemplateExerciseLite[], defaultRestSeconds: number): number {
  let seconds = 0;
  let total = 0;
  for (const r of rows) {
    const n = setCount(r.sets);
    total += n;
    seconds += n * (WORK_SECONDS_PER_SET + Math.max(0, r.rest_seconds ?? defaultRestSeconds));
  }
  if (!total) return 0;
  // no rest after the final set
  const lastRest = rows.length ? Math.max(0, rows[rows.length - 1].rest_seconds ?? defaultRestSeconds) : 0;
  seconds -= lastRest;
  return Math.max(5, Math.round(seconds / 60 / 5) * 5);
}

/** "today" / "yesterday" / "3 days ago" / "2 weeks ago" / "3 months ago". */
export function relativeDays(iso: string, now: Date = new Date()): string {
  const d = daysBetween(toDay(new Date(iso)), toDay(now));
  if (d <= 0) return t('today');
  if (d === 1) return t('yesterday');
  if (d < 14) return t('{n} days ago', { n: d });
  if (d < 60) return t('{n} weeks ago', { n: Math.floor(d / 7) });
  if (d < 365) return t('{n} months ago', { n: Math.floor(d / 30) });
  return tp(Math.floor(d / 365), '{n} year ago', '{n} years ago');
}

/** Latest of several ISO timestamps (null when none). */
export function latestIso(...list: (string | null | undefined)[]): string | null {
  return list.filter((x): x is string => !!x).sort().pop() ?? null;
}

/** One-line summary for a template card. */
export function templateSummary(rows: readonly TemplateExerciseLite[], defaultRestSeconds: number, lastDone: string | null, now: Date = new Date()): string {
  const parts = [tp(rows.length, '{n} exercise', '{n} exercises')];
  const min = estimateMinutes(rows, defaultRestSeconds);
  if (min) parts.push(t('~{n} min', { n: min }));
  parts.push(lastDone ? t('last done {when}', { when: relativeDays(lastDone, now) }) : t('not done yet'));
  return parts.join(' · ');
}
