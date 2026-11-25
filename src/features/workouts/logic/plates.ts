/** Plate calculator (pure, tested). All values in the user's display unit (kg or lb). */
import type { WeightUnit } from '@/lib/units';

export type PlateSetup = { bar: number; plates: number[] };

export const DEFAULT_PLATES: Record<WeightUnit, PlateSetup> = {
  kg: { bar: 20, plates: [25, 20, 15, 10, 5, 2.5, 1.25] },
  lb: { bar: 45, plates: [45, 35, 25, 10, 5, 2.5] },
};

/** Every plate size offered in the settings (the user switches each on/off). */
export const PLATE_CHOICES: Record<WeightUnit, number[]> = {
  kg: [25, 20, 15, 10, 5, 2.5, 2, 1.25, 1, 0.5],
  lb: [55, 45, 35, 25, 15, 10, 5, 2.5, 1.25],
};

export const BAR_CHOICES: Record<WeightUnit, number[]> = {
  kg: [20, 15, 10, 7, 0],
  lb: [45, 35, 25, 15, 0],
};

export type PlateLoad = {
  /** Plates on ONE side, heaviest first (one entry per plate). */
  perSide: number[];
  /** Total weight actually loaded (bar + both sides). */
  loaded: number;
  /** target − loaded (> 0 when the target can't be made exactly). */
  missing: number;
};

const r3 = (n: number) => Math.round(n * 1000) / 1000;

/**
 * Plates per side for `target` (greedy, heaviest first; unlimited pairs of each
 * size). A target below the bar loads nothing.
 */
export function platesFor(target: number, setup: PlateSetup): PlateLoad {
  const sizes = [...new Set(setup.plates.filter((p) => p > 0))].sort((a, b) => b - a);
  let side = r3(Math.max(0, (target - setup.bar) / 2));
  const perSide: number[] = [];
  for (const p of sizes) {
    while (side + 1e-9 >= p) {
      perSide.push(p);
      side = r3(side - p);
    }
  }
  const loaded = r3(setup.bar + 2 * perSide.reduce((s, p) => s + p, 0));
  return { perSide, loaded, missing: r3(Math.max(0, target - loaded)) };
}

/** Group "20, 20, 5" → [{plate: 20, count: 2}, {plate: 5, count: 1}]. */
export function groupPlates(perSide: readonly number[]): { plate: number; count: number }[] {
  const out: { plate: number; count: number }[] = [];
  for (const p of perSide) {
    const last = out[out.length - 1];
    if (last && last.plate === p) last.count++;
    else out.push({ plate: p, count: 1 });
  }
  return out;
}
