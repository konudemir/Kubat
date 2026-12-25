/**
 * Which unit an exercise's weights are typed and shown in (pure, tested).
 * Storage is always kg; this only picks the display/input unit.
 */
import { KG_PER_LB, type WeightUnit } from '@/lib/units';

export type UnitMap = Record<string, WeightUnit>;

/** Equipment key guessed from a name such as "Chest Press (Machine)" (imports, custom exercises marked "other"). */
export function equipmentFromName(name: string): string {
  const n = name.toLowerCase();
  if (/\b(machine|smith|plate loaded)\b/.test(n)) return 'machine';
  if (/\bcable\b/.test(n)) return 'cable';
  if (/\bdumbbells?\b/.test(n)) return 'dumbbell';
  if (/\bbarbell\b/.test(n)) return 'barbell';
  if (/\bkettlebells?\b/.test(n)) return 'kettlebells';
  if (/\bbands?\b/.test(n)) return 'bands';
  return 'other';
}

/** Weight-stack equipment: machines and cable stations. */
export const isMachine = (equipment: string) => equipment === 'machine' || equipment === 'cable';

/** Machines and cables are marked in lb, dumbbells in kg; anything else follows the app's weight unit. */
export function defaultWeightUnit(ex: { equipment: string; name: string } | undefined, app: WeightUnit): WeightUnit {
  if (!ex) return app;
  const eq = ex.equipment === 'other' ? equipmentFromName(ex.name) : ex.equipment;
  return isMachine(eq) ? 'lb' : eq === 'dumbbell' ? 'kg' : app;
}

export const otherUnit = (u: WeightUnit): WeightUnit => (u === 'kg' ? 'lb' : 'kg');

/** Warm-up weight (kg): half the working weight on a loadable step of the unit (2.5 kg / 5 lb). */
export function warmupKg(workingKg: number, unit: WeightUnit): number {
  const step = unit === 'kg' ? 2.5 : 5 * KG_PER_LB;
  return Math.round((workingKg * 0.5) / step) * step;
}

/** Reads the synced profiles.exercise_units jsonb (ignores anything that isn't kg/lb). */
export function readUnitMap(v: unknown): UnitMap {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
  return Object.fromEntries(Object.entries(v).filter(([, u]) => u === 'kg' || u === 'lb')) as UnitMap;
}
