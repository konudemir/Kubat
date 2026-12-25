/**
 * Strong's CSV has had several layouts; `strongRow` turns a row of any of them into the oldest
 * one's column names (pure, tested):
 *  - Date, Workout Name, Duration, Exercise Name, Set Order, Weight, Reps, Distance, Seconds, …
 *  - the same with "Weight Unit" / "Distance Unit" / "Workout Duration"
 *  - "Duration (sec)", "Weight (kg)", "Distance (meters)"
 *  - Workout, Exercise, Set, "Workout Duration (s)", "Duration (s)" (= the set's time), "Exercise Notes"
 */
import { distanceFromDisplay, parseDecimal, type DistanceUnit, type WeightUnit } from '@/lib/units';

type Rec = Record<string, string>;

/** Header line (lower case) of a Strong export: a workout and an exercise column. */
export const STRONG_HEAD = /(?=.*(^|[;,"])(exercise name|exercise)([;,"]|$))(?=.*(^|[;,"])(workout name|workout)([;,"]|$))/;

const pick = (r: Rec, ...keys: string[]) => keys.map((k) => r[k]).find((v) => v !== undefined) ?? '';

/** Value and unit of "weight", "weight (kg)", "weight (lbs)"… */
function measured(r: Rec, name: string): { value: string; unit: string } {
  const key = Object.keys(r).find((k) => k === name || (k.startsWith(`${name} (`) && r[k] !== '')) ?? Object.keys(r).find((k) => k.startsWith(`${name} (`));
  if (!key) return { value: '', unit: '' };
  return { value: r[key], unit: (/\((.+)\)$/.exec(key)?.[1] ?? r[`${name} unit`] ?? '').trim().toLowerCase() };
}

function metersOf(value: string, unit: string, fallback: DistanceUnit): number {
  const n = parseDecimal(value) ?? 0;
  if (/^(m|meters?|metres?)$/.test(unit)) return n;
  if (/^(ft|feet)$/.test(unit)) return n * 0.3048;
  if (/^(yd|yards?)$/.test(unit)) return n * 0.9144;
  return distanceFromDisplay(n, unit.startsWith('mi') ? 'mi' : unit.startsWith('k') ? 'km' : fallback);
}

/** Null = not a set (rest timer and note rows; a rest timer row carries its seconds). */
export function strongRow(r: Rec, units: { weight: WeightUnit; distance: DistanceUnit }): Rec | null {
  const order = pick(r, 'set order', 'set');
  if (/^(rest timer|note)$/i.test(order.trim())) return null;
  const w = measured(r, 'weight');
  const d = measured(r, 'distance');
  return {
    date: pick(r, 'date'),
    'workout name': pick(r, 'workout name', 'workout'),
    'exercise name': pick(r, 'exercise name', 'exercise'),
    'set order': order,
    duration: pick(r, 'workout duration (s)', 'workout duration (sec)', 'workout duration', 'duration (sec)', 'duration'),
    seconds: pick(r, 'seconds', 'duration (s)'),
    weight: w.value,
    'weight unit': w.unit.startsWith('lb') ? 'lb' : w.unit.startsWith('k') ? 'kg' : units.weight,
    distance_m: String(metersOf(d.value, d.unit, units.distance)),
    reps: pick(r, 'reps'),
    notes: pick(r, 'notes', 'exercise notes'),
    'workout notes': pick(r, 'workout notes'),
  };
}
