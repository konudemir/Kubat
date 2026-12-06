/** Which days the "Ask AI" report covers (pure, tested). Days are local 'YYYY-MM-DD'. */
import { addDays, daysBetween } from '@/lib/dates';

export type RangeKind = 'day' | 'week' | 'month' | 'custom';
/** Parts the user can send, each on/off: workouts, food (+ maintenance), water, weigh-ins, body measurements, creatine, fasting, about me. */
export type Part = 'gym' | 'food' | 'water' | 'weight' | 'body' | 'creatine' | 'fasting' | 'me';
export const PARTS: readonly Part[] = ['gym', 'food', 'water', 'weight', 'body', 'creatine', 'fasting', 'me'];
export type Parts = Readonly<Record<Part, boolean>>;
export const ALL_PARTS: Parts = { gym: true, food: true, water: true, weight: true, body: true, creatine: true, fasting: true, me: true };
export const NO_PARTS: Parts = { gym: false, food: false, water: false, weight: false, body: false, creatine: false, fasting: false, me: false };

/** Flip one part. */
export const togglePart = (p: Parts, k: Part): Parts => ({ ...p, [k]: !p[k] });
export const anyPart = (p: Parts) => PARTS.some((k) => p[k]);
export const allParts = (p: Parts) => PARTS.every((k) => p[k]);

/** Longest range the report accepts (a year). */
export const MAX_RANGE_DAYS = 366;

export type Range = { start: string; end: string };

/**
 * day = just `end`; week = the 7 days ending `end`; month = the 30 days ending `end`;
 * custom = `from`..`end` (swapped if reversed, clamped to MAX_RANGE_DAYS).
 */
export function rangeFor(kind: RangeKind, end: string, from?: string): Range {
  if (kind === 'day') return { start: end, end };
  if (kind === 'week') return { start: addDays(end, -6), end };
  if (kind === 'month') return { start: addDays(end, -29), end };
  let a = from ?? end;
  let b = end;
  if (a > b) [a, b] = [b, a];
  if (daysBetween(a, b) + 1 > MAX_RANGE_DAYS) a = addDays(b, -(MAX_RANGE_DAYS - 1));
  return { start: a, end: b };
}

export const rangeDays = (r: Range) => daysBetween(r.start, r.end) + 1;

