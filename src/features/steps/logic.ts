/** Step counts from Health Connect (pure, tested). */
import { addDays, fromDay } from '@/lib/dates';

/** How often the count is read again while the card is on screen. */
export const REFRESH_MS = 30_000;

/** Local midnight to the next one, or to now for a day that is still running. Null for a future day. */
export function dayWindow(day: string, now: Date): { startTime: string; endTime: string } | null {
  const start = fromDay(day);
  const next = fromDay(addDays(day, 1));
  start.setHours(0, 0, 0, 0);
  next.setHours(0, 0, 0, 0);
  const end = now < next ? now : next;
  return end > start ? { startTime: start.toISOString(), endTime: end.toISOString() } : null;
}

export type StepRecord = { startTime: string; endTime: string; count: number; origin: string };

/**
 * Steps from raw records, for when Health Connect's own total is 0 although an
 * app did write steps. Phone and watch apps count the same walk, so the app with
 * the most steps wins instead of adding them up. A record that crosses the
 * window's edge counts for the part inside. Null = no records at all.
 */
export function stepsFromRecords(records: readonly StepRecord[], window: { startTime: string; endTime: string }): number | null {
  const from = Date.parse(window.startTime);
  const to = Date.parse(window.endTime);
  const byOrigin = new Map<string, number>();
  for (const r of records) {
    const a = Date.parse(r.startTime);
    const b = Date.parse(r.endTime);
    const inside = Math.min(b, to) - Math.max(a, from);
    const share = b > a ? Math.max(0, inside) / (b - a) : a >= from && a < to ? 1 : 0;
    if (share > 0) byOrigin.set(r.origin, (byOrigin.get(r.origin) ?? 0) + r.count * share);
  }
  return byOrigin.size ? Math.round(Math.max(...byOrigin.values())) : null;
}

export type StepsFix = { day: string; offset: number } | null;

/** The user typed the day's real total (from another app): remember what Health Connect missed. */
export const stepsFixFor = (day: string, typed: number, count: number | null | undefined): StepsFix => ({ day, offset: Math.round(typed) - Math.round(count ?? 0) });

/** The count to use, or null = no data, fall back to the usual steps (0 almost always means no app shared any). */
export function measuredSteps(count: number | null | undefined, day?: string, fix: StepsFix = null): number | null {
  const base = count && Number.isFinite(count) && count > 0 ? count : 0;
  const n = Math.round(base + (fix && fix.day === day ? fix.offset : 0));
  return n > 0 ? n : null;
}
