/** Which days the "Ask AI" report covers (pure, tested). Days are local 'YYYY-MM-DD'. */
import { addDays, daysBetween } from '@/lib/dates';

export type RangeKind = 'day' | 'week' | 'month' | 'custom';
/** What goes into the report: gym only, diet only, both, or everything (adds weight, measurements). */
export type Scope = 'gym' | 'diet' | 'both' | 'all';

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

export const includesGym = (s: Scope) => s !== 'diet';
export const includesDiet = (s: Scope) => s !== 'gym';
export const includesBody = (s: Scope) => s === 'all';
