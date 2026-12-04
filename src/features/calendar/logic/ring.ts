/**
 * Calendar "goal ring" per day (pure, tested). Days are LOCAL 'YYYY-MM-DD'.
 *
 * Every day from sign-up to today gets a ring split in three equal arcs (a third each):
 *   top          = workout done, split: left 2/9 of the circle = a normal workout,
 *                  right 1/9 = a core workout (> 80 % of its working sets train the abs)
 *   bottom-left  = calories at or under the goal
 *   bottom-right = protein at or over 80 % of the goal
 * An arc is either HIT (solid, thick) or CLOSE (thin and faded; the closer,
 * the stronger the tint). A miss that isn't close stays an empty track.
 */
import { localDayOf } from './calendar';

/** Protein counts as hit at this share of the protein goal. */
export const PROTEIN_HIT_SHARE = 0.8;
/** Calories up to this much over the goal still show as "close" (fading out). */
const KCAL_CLOSE_OVER = 0.25;
/** Protein below this share of the hit line is too far to show as "close". */
const PROTEIN_CLOSE_FROM = 0.5;

/** One diet arc: `hit` or how close it was (0 = far … <1 = almost). null = nothing logged. */
export type Arc = { hit: true } | { hit: false; closeness: number } | null;

export type DayRing = {
  /** a normal (non-core) workout that day */
  workout: boolean;
  /** a core workout that day */
  core: boolean;
  calories: Arc;
  protein: Arc;
  /** Weigh-in or body measurement that day. */
  body: boolean;
  /** Answered "not a full day of eating": diet arcs are left empty. */
  partial: boolean;
};

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** Calories arc: hit when 0 < kcal ≤ goal; close when a little over (≤ +25 %). */
export function caloriesArc(kcal: number, goal: number): Arc {
  if (!(kcal > 0) || !(goal > 0)) return null;
  if (kcal <= goal) return { hit: true };
  const over = kcal / goal - 1;
  return { hit: false, closeness: clamp01(1 - over / KCAL_CLOSE_OVER) };
}

/** Protein arc: hit at ≥ 80 % of the goal; close from half of that up. */
export function proteinArc(grams: number, goal: number, logged: boolean): Arc {
  if (!logged || !(goal > 0)) return null;
  const share = (grams > 0 ? grams : 0) / (goal * PROTEIN_HIT_SHARE);
  if (share >= 1) return { hit: true };
  return { hit: false, closeness: clamp01((share - PROTEIN_CLOSE_FROM) / (1 - PROTEIN_CLOSE_FROM)) };
}

export const isHit = (a: Arc) => !!a && a.hit;

/** Opacity of an arc's color: 1 when hit, 0.15–0.45 when close, 0 otherwise (track only). */
export function arcOpacity(a: Arc): number {
  if (!a) return 0;
  if (a.hit) return 1;
  return a.closeness > 0 ? 0.15 + 0.3 * a.closeness : 0;
}

export type RingInput = {
  workouts: readonly { id?: string; started_at: string }[];
  /** ids of core workouts (see `isCoreWorkout`) */
  coreWorkouts?: ReadonlySet<string>;
  /** calories + protein per day */
  byDay: ReadonlyMap<string, { calories: number; protein_g: number }>;
  bodyDays: readonly string[];
  calorieGoal: number;
  proteinGoal: number;
  partialDays?: ReadonlySet<string>;
};

/** Rings for every day that has something. Days without an entry still get an empty ring (see `showsRing`). */
export function buildRings(i: RingInput): Map<string, DayRing> {
  const m = new Map<string, DayRing>();
  const get = (d: string) => {
    let v = m.get(d);
    if (!v) {
      v = { workout: false, core: false, calories: null, protein: null, body: false, partial: false };
      m.set(d, v);
    }
    return v;
  };
  for (const w of i.workouts) {
    const r = get(localDayOf(w.started_at));
    if (w.id && i.coreWorkouts?.has(w.id)) r.core = true;
    else r.workout = true;
  }
  for (const [d, t] of i.byDay) {
    if (!(t.calories > 0)) continue;
    const r = get(d);
    if (i.partialDays?.has(d)) {
      r.partial = true;
      continue;
    }
    r.calories = caloriesArc(t.calories, i.calorieGoal);
    r.protein = proteinArc(t.protein_g, i.proteinGoal, true);
  }
  for (const d of i.bodyDays) get(d).body = true;
  return m;
}

/** An (empty) ring is drawn for every day from sign-up to today, and on any other day that has data. */
export function showsRing(day: string, today: string, signupDay: string | null, hasData: boolean): boolean {
  if (hasData) return true;
  if (day > today) return false;
  return signupDay ? day >= signupDay : false;
}

export type RingSummary = { workoutDays: number; loggedDays: number; caloriesHit: number; proteinHit: number; bothHit: number };

/** Counts for [start, end]: workout days, full food days, days each diet goal was hit, days both were hit. */
export function ringSummary(rings: ReadonlyMap<string, DayRing>, start: string, end: string): RingSummary {
  const s: RingSummary = { workoutDays: 0, loggedDays: 0, caloriesHit: 0, proteinHit: 0, bothHit: 0 };
  for (const [d, r] of rings) {
    if (d < start || d > end) continue;
    if (r.workout || r.core) s.workoutDays++;
    if (!r.calories) continue;
    s.loggedDays++;
    const c = isHit(r.calories);
    const p = isHit(r.protein);
    if (c) s.caloriesHit++;
    if (p) s.proteinHit++;
    if (c && p) s.bothHit++;
  }
  return s;
}
