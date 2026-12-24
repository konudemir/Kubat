import { addDays } from '@/lib/dates';
import { cmp } from '@/lib/order';

export type WeighIn = { date: string; weight_kg: number };

/** Latest weigh-in per day (input may contain several per day). */
export function dailyWeights(list: readonly (WeighIn & { created_at?: string })[]): WeighIn[] {
  const byDay = new Map<string, WeighIn & { created_at?: string }>();
  for (const w of list) {
    const prev = byDay.get(w.date);
    if (!prev || (w.created_at ?? '') >= (prev.created_at ?? '')) byDay.set(w.date, w);
  }
  return [...byDay.values()].map(({ date, weight_kg }) => ({ date, weight_kg })).sort((a, b) => cmp(a.date, b.date));
}

/**
 * Trailing moving average over a calendar window (default 7 days), computed
 * for each weigh-in day using the weigh-ins in [day-6, day].
 */
export function movingAverage(weights: readonly WeighIn[], windowDays = 7): WeighIn[] {
  const sorted = [...weights].sort((a, b) => cmp(a.date, b.date));
  return sorted.map((w) => {
    const from = addDays(w.date, -(windowDays - 1));
    const inWin = sorted.filter((x) => x.date >= from && x.date <= w.date);
    const avg = inWin.reduce((s, x) => s + x.weight_kg, 0) / inWin.length;
    return { date: w.date, weight_kg: Math.round(avg * 100) / 100 };
  });
}

/**
 * Change in the moving average over the last `days` days, using the
 * closest available points. Returns null if not enough data.
 */
export function weightChange(weights: readonly WeighIn[], days: number, ref?: string): number | null {
  const ma = movingAverage(weights);
  if (ma.length < 2) return null;
  const last = ref ? [...ma].reverse().find((p) => p.date <= ref) : ma[ma.length - 1];
  if (!last) return null;
  const target = addDays(last.date, -days);
  // closest point at or before target; else the earliest point after it (within window)
  const before = [...ma].reverse().find((p) => p.date <= target);
  const base = before ?? ma.find((p) => p.date > target && p.date < last.date);
  if (!base || base.date === last.date) return null;
  return Math.round((last.weight_kg - base.weight_kg) * 100) / 100;
}

