/** Pure aggregations for the Progress screen (tested). Days are local 'YYYY-MM-DD'. */
import { isOnTarget } from '@/features/diet/logic/totals';
import type { Macros } from '@/features/diet/types';
import { addDays, dayRange, startOfWeek, toDay } from '@/lib/dates';
import { t } from '@/lib/i18n';
import { cmp } from '@/lib/order';

export type RangeKey = '1W' | '1M' | '3M' | '1Y' | 'ALL';
export const RANGES: { value: RangeKey; label: string }[] = [
  { value: '1W', get label() { return t('1W'); } },
  { value: '1M', get label() { return t('1M'); } },
  { value: '3M', get label() { return t('3M'); } },
  { value: '1Y', get label() { return t('1Y'); } },
  { value: 'ALL', get label() { return t('All'); } },
];
const RANGE_DAYS: Record<Exclude<RangeKey, 'ALL'>, number> = { '1W': 7, '1M': 30, '3M': 90, '1Y': 365 };
export const ALL_START = '2000-01-01';

/** First day included in a range ending at `ref` (inclusive). */
export function rangeStart(range: RangeKey, ref: string): string {
  return range === 'ALL' ? ALL_START : addDays(ref, -(RANGE_DAYS[range] - 1));
}

export type WorkoutLite = { started_at: string; total_volume_kg: number | string; duration_seconds?: number };

const localDay = (iso: string) => toDay(new Date(iso));

/**
 * Workouts per Monday-week between start and end (inclusive), with summed
 * volume. Weeks without workouts are included (count 0). `start` may be
 * ALL_START: then buckets begin at the first workout's week.
 */
export function weeklyWorkouts(workouts: readonly WorkoutLite[], start: string, end: string): { week: string; count: number; volume: number }[] {
  const inRange = workouts.map((w) => ({ day: localDay(w.started_at), vol: Number(w.total_volume_kg) || 0 })).filter((w) => w.day >= start && w.day <= end);
  const first = start === ALL_START ? (inRange.map((w) => w.day).sort()[0] ?? end) : start;
  const out: { week: string; count: number; volume: number }[] = [];
  const idx = new Map<string, number>();
  for (let wk = startOfWeek(first); wk <= end; wk = addDays(wk, 7)) {
    idx.set(wk, out.length);
    out.push({ week: wk, count: 0, volume: 0 });
  }
  for (const w of inRange) {
    const i = idx.get(startOfWeek(w.day));
    if (i === undefined) continue;
    out[i].count++;
    out[i].volume += w.vol;
  }
  return out;
}

/** Volume per day (sum of workouts that day). */
export function volumeByDay(workouts: readonly WorkoutLite[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const w of workouts) {
    const d = localDay(w.started_at);
    m.set(d, (m.get(d) ?? 0) + (Number(w.total_volume_kg) || 0));
  }
  return m;
}

/**
 * Heatmap level 0..4 (0 = nothing logged). Scaled between the smallest and
 * largest non-zero value on screen so similar sessions still differ visibly.
 */
export function heatLevel(value: number, max: number, min = 0): 0 | 1 | 2 | 3 | 4 {
  if (!(value > 0)) return 0;
  if (!(max > 0)) return 1;
  if (max <= min) return 3;
  const r = (value - min) / (max - min);
  if (r >= 0.75) return 4;
  if (r >= 0.5) return 3;
  if (r >= 0.25) return 2;
  return 1;
}

export type BodyStats = { start: number; current: number; change: number; min: number; max: number } | null;

/** Start/current/change of the weigh-ins inside [start, end]. */
export function bodyStats(weights: readonly { date: string; weight_kg: number }[], start: string, end: string): BodyStats {
  const inR = weights.filter((w) => w.date >= start && w.date <= end).sort((a, b) => cmp(a.date, b.date));
  if (!inR.length) return null;
  const s = inR[0].weight_kg;
  const c = inR[inR.length - 1].weight_kg;
  const ws = inR.map((w) => w.weight_kg);
  return { start: s, current: c, change: Math.round((c - s) * 100) / 100, min: Math.min(...ws), max: Math.max(...ws) };
}

export type NutritionSummary = {
  loggedDays: number;
  avgCalories: number;
  avgProtein: number;
  avgCarbs: number;
  avgFat: number;
  /** Share of calories from each macro (0..1), from 4/4/9. */
  split: { protein: number; carbs: number; fat: number };
  daysOnTarget: number;
};

/**
 * Averages over logged days in [start, end]; days on target = within ±tolerance of the calorie goal.
 * `exclude` = days answered "not a full day of eating" (left out entirely).
 */
export function nutritionSummary(byDay: ReadonlyMap<string, Macros>, start: string, end: string, calorieTarget: number, tolerance = 0.1, exclude?: ReadonlySet<string>): NutritionSummary {
  const logged: Macros[] = [];
  for (const [d, m] of byDay) if (d >= start && d <= end && m.calories > 0 && !exclude?.has(d)) logged.push(m);
  const n = logged.length || 1;
  const sum = logged.reduce((a, m) => ({ c: a.c + m.calories, p: a.p + m.protein_g, cb: a.cb + m.carbs_g, f: a.f + m.fat_g }), { c: 0, p: 0, cb: 0, f: 0 });
  const kP = sum.p * 4;
  const kC = sum.cb * 4;
  const kF = sum.f * 9;
  const kT = kP + kC + kF || 1;
  return {
    loggedDays: logged.length,
    avgCalories: Math.round(sum.c / n),
    avgProtein: Math.round(sum.p / n),
    avgCarbs: Math.round(sum.cb / n),
    avgFat: Math.round(sum.f / n),
    split: { protein: kP / kT, carbs: kC / kT, fat: kF / kT },
    daysOnTarget: logged.filter((m) => isOnTarget(m.calories, calorieTarget, tolerance)).length,
  };
}

export type DailyCalories = {
  day: string;
  /** null = nothing logged ("not logged", drawn as a muted gap — never a 0 bar) */
  kcal: number | null;
  /** answered "not a full day of eating" (drawn muted, left out of averages) */
  partial: boolean;
};

/** Daily calories for each day in [start, end]. Range capped to `maxDays` most recent days. */
export function dailyCalories(byDay: ReadonlyMap<string, Macros>, start: string, end: string, maxDays = 366, partial?: ReadonlySet<string>): DailyCalories[] {
  const from = start === ALL_START ? ([...byDay.keys()].sort()[0] ?? end) : start;
  const days = dayRange(from, end).slice(-maxDays);
  return days.map((d) => {
    const k = byDay.get(d)?.calories ?? 0;
    return { day: d, kcal: k > 0 ? k : null, partial: k > 0 && !!partial?.has(d) };
  });
}

export type PRLite = { exercise_id: string; weight_kg: number | string; reps: number; performed_at: string };

/** Latest PR per exercise, newest first. */
export function latestPRs<T extends PRLite>(sets: readonly T[], limit = 8): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const s of [...sets].sort((a, b) => cmp(b.performed_at, a.performed_at))) {
    if (seen.has(s.exercise_id)) continue;
    seen.add(s.exercise_id);
    out.push(s);
    if (out.length >= limit) break;
  }
  return out;
}
