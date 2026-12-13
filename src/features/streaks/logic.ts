/**
 * Habit streaks (pure, tested). Daily habits count consecutive days ending today; a day not
 * done yet today doesn't break it (counts back from yesterday). Workouts count whole weeks
 * (Mon–Sun) that reached the weekly goal; the current week keeps the streak alive until it ends.
 */
import { addDays, startOfWeek } from '@/lib/dates';

export type StreakKey = 'food' | 'protein' | 'water' | 'creatine' | 'workouts' | 'alcoholFree';
export type Streak = { key: StreakKey; current: number; best: number; unit: 'days' | 'weeks'; doneToday: boolean };

/** Consecutive days in `days` ending at `ref` (or yesterday, when `ref` isn't done yet). */
export function currentRun(days: ReadonlySet<string>, ref: string): number {
  let d = days.has(ref) ? ref : addDays(ref, -1);
  let n = 0;
  while (days.has(d)) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

/** Longest run of consecutive days in the set. */
export function bestRun(days: ReadonlySet<string>): number {
  let best = 0;
  for (const d of days) {
    if (days.has(addDays(d, -1))) continue; // not the start of a run
    let n = 0;
    let x = d;
    while (days.has(x)) {
      n++;
      x = addDays(x, 1);
    }
    best = Math.max(best, n);
  }
  return best;
}

export function dailyStreak(key: StreakKey, days: ReadonlySet<string>, ref: string): Streak {
  return { key, current: currentRun(days, ref), best: bestRun(days), unit: 'days', doneToday: days.has(ref) };
}

/** Weeks (by Monday) that reached `goal` workouts; the current week counts once it is reached. */
export function weeklyStreak(workoutDays: readonly string[], goal: number, ref: string): Streak {
  const perWeek = new Map<string, number>();
  for (const d of workoutDays) {
    const w = startOfWeek(d);
    perWeek.set(w, (perWeek.get(w) ?? 0) + 1);
  }
  const hit = new Set([...perWeek].filter(([, n]) => n >= Math.max(1, goal)).map(([w]) => w));
  const thisWeek = startOfWeek(ref);
  let w = hit.has(thisWeek) ? thisWeek : addDays(thisWeek, -7);
  let current = 0;
  while (hit.has(w)) {
    current++;
    w = addDays(w, -7);
  }
  let best = 0;
  for (const s of hit) {
    if (hit.has(addDays(s, -7))) continue;
    let n = 0;
    let x = s;
    while (hit.has(x)) {
      n++;
      x = addDays(x, 7);
    }
    best = Math.max(best, n);
  }
  return { key: 'workouts', current, best, unit: 'weeks', doneToday: hit.has(thisWeek) };
}

/** Days with a daily total at or above `min` (`min` ≤ 0 = never). */
export function daysReaching(rows: readonly { date: string; value: number }[], min: number): Set<string> {
  const sum = new Map<string, number>();
  for (const r of rows) sum.set(r.date, (sum.get(r.date) ?? 0) + (Number(r.value) || 0));
  return new Set(min > 0 ? [...sum].filter(([, v]) => v >= min - 1e-9).map(([d]) => d) : []);
}

/**
 * Alcohol-free days since tracking started (`from` = first day drinks were tracked, else
 * `start`): every day from then to `ref` without an alcoholic drink.
 */
export function alcoholFreeDays(alcoholDays: ReadonlySet<string>, from: string, ref: string): Set<string> {
  const out = new Set<string>();
  for (let d = from; d <= ref; d = addDays(d, 1)) if (!alcoholDays.has(d)) out.add(d);
  return out;
}
