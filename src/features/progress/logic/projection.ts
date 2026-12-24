/** When will the goal weight be reached at the current pace? (pure, tested) */
import { linearRegression } from '@/features/tdee/logic';
import { addDays, daysBetween } from '@/lib/dates';
import { cmp } from '@/lib/order';

export type WeighIn = { date: string; weight_kg: number };

export type Projection =
  | { kind: 'reached'; current: number }
  | { kind: 'eta'; current: number; perWeek: number; date: string; days: number }
  | { kind: 'away'; current: number; perWeek: number }
  | { kind: 'flat'; current: number; perWeek: number }
  | { kind: 'far'; current: number; perWeek: number }
  | { kind: 'not-enough' };

/** Weigh-ins of the last `windowDays` (≥ 4 spanning ≥ 7 days) give the pace. */
export const PROJECTION_WINDOW = 28;
/** Slower than this (kg/week) counts as holding steady. */
export const FLAT_PER_WEEK = 0.05;
/** Further away than this is not shown as a date. */
export const MAX_DAYS = 730;
/** Within this of the goal (kg) counts as reached. */
export const REACHED_KG = 0.3;

export function goalProjection(weights: readonly WeighIn[], goalKg: number | null, ref: string, windowDays = PROJECTION_WINDOW): Projection | null {
  if (!goalKg || !(goalKg > 0)) return null;
  const sorted = [...weights].sort((a, b) => cmp(a.date, b.date));
  const from = addDays(ref, -windowDays);
  const win = sorted.filter((w) => w.date > from && w.date <= ref);
  if (win.length < 4 || daysBetween(win[0].date, win[win.length - 1].date) < 7) return { kind: 'not-enough' };
  const reg = linearRegression(win.map((w) => ({ x: daysBetween(win[0].date, w.date), y: w.weight_kg })));
  if (!reg) return { kind: 'not-enough' };
  const lastX = daysBetween(win[0].date, ref);
  const current = Math.round((reg.intercept + reg.slope * lastX) * 10) / 10;
  const perWeek = Math.round(reg.slope * 7 * 100) / 100;
  const diff = goalKg - current;
  if (Math.abs(diff) <= REACHED_KG) return { kind: 'reached', current };
  if (Math.abs(perWeek) < FLAT_PER_WEEK) return { kind: 'flat', current, perWeek };
  if (Math.sign(diff) !== Math.sign(reg.slope)) return { kind: 'away', current, perWeek };
  const days = Math.ceil(diff / reg.slope - 1e-6);
  if (days > MAX_DAYS) return { kind: 'far', current, perWeek };
  return { kind: 'eta', current, perWeek, date: addDays(ref, days), days };
}

/** Straight line from today's trend to the goal date, for the weight chart. */
export function projectionLine(p: Projection | null, goalKg: number | null, ref: string): WeighIn[] {
  if (!p || p.kind !== 'eta' || !goalKg) return [];
  return [
    { date: ref, weight_kg: p.current },
    { date: p.date, weight_kg: goalKg },
  ];
}
