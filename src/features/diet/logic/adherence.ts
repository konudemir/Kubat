/** Per-day goal adherence for the weekly summary (pure, tested). */
import type { Macros } from '../types';
import { isOnTarget } from './totals';

export type Adherence = {
  /** days with food logged (partial days excluded) */
  logged: number;
  calories: number;
  /** protein ≥ 90 % of the goal */
  protein: number;
  /** calories on target AND protein hit */
  both: number;
  /** per day, in order: null = not logged / partial */
  days: ({ calories: boolean; protein: boolean } | null)[];
};

export const PROTEIN_HIT = 0.9;

export function weekAdherence(byDay: ReadonlyMap<string, Macros>, days: readonly string[], goals: { calories: number; protein_g: number }, tolerance: number, exclude?: ReadonlySet<string>): Adherence {
  const out: Adherence = { logged: 0, calories: 0, protein: 0, both: 0, days: [] };
  for (const d of days) {
    const m = byDay.get(d);
    if (!m || m.calories <= 0 || exclude?.has(d)) {
      out.days.push(null);
      continue;
    }
    const cal = isOnTarget(m.calories, goals.calories, tolerance);
    const pro = goals.protein_g > 0 && m.protein_g >= goals.protein_g * PROTEIN_HIT;
    out.logged++;
    if (cal) out.calories++;
    if (pro) out.protein++;
    if (cal && pro) out.both++;
    out.days.push({ calories: cal, protein: pro });
  }
  return out;
}
