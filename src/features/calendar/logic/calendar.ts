/**
 * Calendar aggregations (pure, tested). Days are LOCAL 'YYYY-MM-DD'.
 * Workouts are placed on the local day of `started_at` (a 23:30 session
 * belongs to that evening, not to the next UTC day).
 */
import { isOnTarget } from '@/features/diet/logic/totals';
import { addDays, toDay } from '@/lib/dates';
import { cmp } from '@/lib/order';

/** 'partial' = answered "not a full day of eating" (neutral marker). */
export type DietStatus = 'on' | 'off' | 'partial' | null;
export type DayMarkers = { workout: boolean; diet: DietStatus; body: boolean };

/** Diet marker: 'on' within ±tolerance of the calorie goal (Goals → on-target range), 'off' outside, null when nothing logged. */
export function dietStatus(kcal: number, target: number, tolerance: number = DEFAULT_TOLERANCE): DietStatus {
  if (!(kcal > 0)) return null;
  return isOnTarget(kcal, target, tolerance) ? 'on' : 'off';
}

const DEFAULT_TOLERANCE = 0.1;

export const localDayOf = (iso: string) => toDay(new Date(iso));

export type CalendarInput = {
  workouts: readonly { started_at: string }[];
  /** kcal per day */
  kcalByDay: ReadonlyMap<string, number>;
  weighInDays: readonly string[];
  measurementDays: readonly string[];
  calorieTarget: number;
  /** On-target range from the goals (0.1 = ±10 %). */
  tolerance?: number;
  /** Days answered "not a full day of eating": no diet marker color, not counted in the month summary. */
  partialDays?: ReadonlySet<string>;
};

/** Markers for every day that has something. */
export function buildMarkers(i: CalendarInput): Map<string, DayMarkers> {
  const m = new Map<string, DayMarkers>();
  const get = (d: string) => {
    let v = m.get(d);
    if (!v) {
      v = { workout: false, diet: null, body: false };
      m.set(d, v);
    }
    return v;
  };
  for (const w of i.workouts) get(localDayOf(w.started_at)).workout = true;
  for (const [d, kcal] of i.kcalByDay) {
    if (i.partialDays?.has(d)) {
      if (kcal > 0) get(d).diet = 'partial';
      continue;
    }
    const s = dietStatus(kcal, i.calorieTarget, i.tolerance);
    if (s) get(d).diet = s;
  }
  for (const d of i.weighInDays) get(d).body = true;
  for (const d of i.measurementDays) get(d).body = true;
  return m;
}

export type MonthSummary = { workouts: number; daysOnTarget: number; loggedDays: number; weightChangeKg: number | null };

/** First/last day of a month (month 0-11). */
export function monthBounds(year: number, month: number): [string, string] {
  return [toDay(new Date(year, month, 1)), toDay(new Date(year, month + 1, 0))];
}

/** Workouts, days on calorie target and weight change (last minus first weigh-in) within [start, end]. */
export function monthSummary(i: CalendarInput & { weights: readonly { date: string; weight_kg: number }[] }, start: string, end: string): MonthSummary {
  const workouts = i.workouts.filter((w) => {
    const d = localDayOf(w.started_at);
    return d >= start && d <= end;
  }).length;
  let daysOnTarget = 0;
  let loggedDays = 0;
  for (const [d, kcal] of i.kcalByDay) {
    if (d < start || d > end || !(kcal > 0) || i.partialDays?.has(d)) continue;
    loggedDays++;
    if (isOnTarget(kcal, i.calorieTarget, i.tolerance ?? DEFAULT_TOLERANCE)) daysOnTarget++;
  }
  const ws = i.weights.filter((w) => w.date >= start && w.date <= end).sort((a, b) => cmp(a.date, b.date));
  const weightChangeKg = ws.length >= 2 ? Math.round((ws[ws.length - 1].weight_kg - ws[0].weight_kg) * 100) / 100 : null;
  return { workouts, daysOnTarget, loggedDays, weightChangeKg };
}

/** Workouts whose local start day is `day`, earliest first. */
export function workoutsOnDay<T extends { started_at: string }>(list: readonly T[], day: string): T[] {
  return list.filter((w) => localDayOf(w.started_at) === day).sort((a, b) => cmp(a.started_at, b.started_at));
}

/** Month after/before (wraps years). */
export function shiftMonth(year: number, month: number, n: number): { y: number; m: number } {
  const d = new Date(year, month + n, 1);
  return { y: d.getFullYear(), m: d.getMonth() };
}

/** Combine a day and a 'HH:MM' time into a local Date. */
export function atTime(day: string, hhmm: string): Date {
  const [y, mo, d] = day.split('-').map(Number);
  const [h, mi] = hhmm.split(':').map(Number);
  return new Date(y, (mo ?? 1) - 1, d ?? 1, Number.isFinite(h) ? h : 0, Number.isFinite(mi) ? mi : 0);
}

export { addDays };
