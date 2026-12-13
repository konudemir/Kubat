/**
 * Exercise alternatives (pure, tested). A live exercise slot can switch between its exercise and
 * alternatives (swipe the card). Each alternative keeps its own sets while you switch; when the
 * workout is saved, the shown one is saved and every other one with completed sets is saved too.
 */
import type { ActiveExercise, ActiveSet, Tracking } from '../types';

/** Ordered choices for a slot: the base exercise, its template alternatives, then the exercise's own list. */
export function slotOptions(ex: Pick<ActiveExercise, 'exerciseId' | 'baseId' | 'templateAlts'>, byExercise: Readonly<Record<string, readonly string[]>>): string[] {
  const base = ex.baseId ?? ex.exerciseId;
  const out: string[] = [];
  for (const id of [base, ...(ex.templateAlts ?? []), ...(byExercise[base] ?? [])]) if (id && !out.includes(id)) out.push(id);
  if (!out.includes(ex.exerciseId)) out.push(ex.exerciseId);
  return out;
}

/** Target for a swipe: dir 1 = next (swipe left), -1 = previous. Wraps around. Null when there is nothing to switch to. */
export function neighbourOption(options: readonly string[], current: string, dir: 1 | -1): string | null {
  if (options.length < 2) return null;
  const i = Math.max(0, options.indexOf(current));
  return options[(i + dir + options.length) % options.length];
}

/** Fresh sets for an alternative: same count, types and reps as the shown ones, no weights, not done. */
export function blankSetsLike(sets: readonly ActiveSet[], newId: () => string): ActiveSet[] {
  const src = sets.length ? sets : [{ id: '', weightKg: null, reps: null, done: false, type: 'normal' as const }];
  return src.map((s) => ({ id: newId(), weightKg: null, reps: s.reps, durationSec: s.durationSec ?? null, distanceM: s.distanceM ?? null, done: false, type: s.type }));
}

/** Switch a slot to another exercise: the shown one goes to the stash, the target comes back from it (or starts blank). */
export function switchSlot(ex: ActiveExercise, to: { id: string; name: string; tracking?: Tracking }, newId: () => string): ActiveExercise {
  if (to.id === ex.exerciseId) return ex;
  const stash = { ...(ex.stash ?? {}) };
  stash[ex.exerciseId] = { rowId: stash[ex.exerciseId]?.rowId ?? newId(), name: ex.name, tracking: ex.tracking, sets: ex.sets };
  const back = stash[to.id];
  delete stash[to.id];
  const tracking = to.tracking ?? 'weight_reps';
  const sameKind = (ex.tracking ?? 'weight_reps') === tracking;
  return {
    ...ex,
    baseId: ex.baseId ?? ex.exerciseId,
    exerciseId: to.id,
    name: to.name,
    tracking,
    sets: back?.sets ?? (sameKind ? blankSetsLike(ex.sets, newId) : [{ id: newId(), weightKg: null, reps: null, done: false, type: 'normal' }]),
    stash,
  };
}

/**
 * Exercises to save: every slot as shown, followed by its stashed alternatives that have
 * completed sets (as their own exercises, same superset group).
 */
export function expandAlternatives(list: readonly ActiveExercise[]): ActiveExercise[] {
  const out: ActiveExercise[] = [];
  for (const ex of list) {
    out.push(ex);
    for (const [id, v] of Object.entries(ex.stash ?? {})) {
      if (!v.sets.some((s) => s.done)) continue;
      out.push({ id: v.rowId, exerciseId: id, name: v.name, tracking: v.tracking, notes: '', restSeconds: ex.restSeconds, supersetId: ex.supersetId ?? null, sets: v.sets });
    }
  }
  return out;
}

/** Add / remove an id in an exercise's own alternatives list (never itself, no duplicates). */
export function withAlternative(list: readonly string[] | undefined, exerciseId: string, altId: string, on: boolean): string[] {
  const cur = (list ?? []).filter((x) => x !== exerciseId);
  if (on) return altId === exerciseId || cur.includes(altId) ? cur : [...cur, altId];
  return cur.filter((x) => x !== altId);
}

/** jsonb from the server → clean list / map. */
export function readAltList(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length <= 200) : [];
}
export function readAltMap(v: unknown): Record<string, string[]> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
  const out: Record<string, string[]> = {};
  for (const [k, list] of Object.entries(v as Record<string, unknown>)) {
    const clean = readAltList(list).filter((x) => x !== k);
    if (clean.length) out[k] = clean;
  }
  return out;
}
