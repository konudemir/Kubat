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

/**
 * The count to use, or null = no data, fall back to the usual steps. Zero is a
 * real answer today (nobody walked yet); on a past day it means nothing was recorded.
 */
export function measuredSteps(count: number | undefined, isToday: boolean): number | null {
  if (count === undefined || !Number.isFinite(count) || count < 0) return null;
  const n = Math.round(count);
  return n === 0 && !isToday ? null : n;
}
