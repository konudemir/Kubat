/**
 * Template card summary (pure, tested):
 * "6 exercises · ~50 min · last done 3 days ago".
 */
import { daysBetween, toDay } from '@/lib/dates';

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
  if (d <= 0) return 'today';
  if (d === 1) return 'yesterday';
  if (d < 14) return `${d} days ago`;
  if (d < 60) return `${Math.floor(d / 7)} weeks ago`;
  if (d < 365) return `${Math.floor(d / 30)} months ago`;
  const y = Math.floor(d / 365);
  return y === 1 ? '1 year ago' : `${y} years ago`;
}

/** Latest of several ISO timestamps (null when none). */
export function latestIso(...list: (string | null | undefined)[]): string | null {
  return list.filter((x): x is string => !!x).sort().pop() ?? null;
}

/** One-line summary for a template card. */
export function templateSummary(rows: readonly TemplateExerciseLite[], defaultRestSeconds: number, lastDone: string | null, now: Date = new Date()): string {
  const parts = [`${rows.length} exercise${rows.length === 1 ? '' : 's'}`];
  const min = estimateMinutes(rows, defaultRestSeconds);
  if (min) parts.push(`~${min} min`);
  parts.push(lastDone ? `last done ${relativeDays(lastDone, now)}` : 'not done yet');
  return parts.join(' · ');
}
