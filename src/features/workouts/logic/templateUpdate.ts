/**
 * After finishing a workout started from a template: how the template can follow it.
 * - 'values': same exercises; sets of exercises that were done take the new weights/reps.
 * - 'all': the template becomes exactly the workout (exercises, order, sets, supersets).
 */
import type { ActiveWorkout, TemplateSet } from '../types';

export type TemplateUpdateMode = 'keep' | 'values' | 'all';

export type TplExercise = { exerciseId: string; name: string; restSeconds: number | null; notes: string; supersetId?: string | null; sets: TemplateSet[]; alternatives?: string[] };

/** Done sets of the workout's exercises, as template exercises (exercises with no done set are left out). */
export function doneExercises(w: Pick<ActiveWorkout, 'exercises'>): TplExercise[] {
  return w.exercises
    .map((e) => ({
      exerciseId: e.exerciseId,
      name: e.name,
      restSeconds: e.restSeconds,
      notes: e.notes ?? '',
      supersetId: e.supersetId ?? null,
      // the slot's other choices stay alternatives (a swiped-to one keeps the original as its alternative)
      alternatives: [e.baseId ?? e.exerciseId, ...(e.templateAlts ?? [])].filter((id, i, all) => id !== e.exerciseId && all.indexOf(id) === i),
      sets: e.sets
        .filter((s) => s.done)
        .map((s) => ({ reps: s.reps, weight_kg: s.weightKg, type: s.type, duration_seconds: s.durationSec ?? null, distance_m: s.distanceM ?? null })),
    }))
    .filter((e) => e.sets.length > 0);
}

/** Keep the template's exercises; each one that was done (matched by exercise, in order) takes the done sets. */
export function applyValues(template: TplExercise[], done: TplExercise[]): TplExercise[] {
  const used = new Set<number>();
  return template.map((te) => {
    const i = done.findIndex((d, j) => !used.has(j) && d.exerciseId === te.exerciseId);
    if (i < 0) return te;
    used.add(i);
    return { ...te, sets: done[i].sets };
  });
}

const setKey = (s: TemplateSet) => `${s.type ?? 'normal'}|${s.weight_kg ?? ''}|${s.reps ?? ''}|${s.duration_seconds ?? ''}|${s.distance_m ?? ''}`;
const exKey = (e: TplExercise) => `${e.exerciseId}:${e.sets.map(setKey).join(',')}`;

/** Whether asking makes sense: 'values' or 'all' would change something. */
export function templateWouldChange(template: TplExercise[], done: TplExercise[]): boolean {
  if (!done.length) return false;
  const cur = template.map(exKey).join(';');
  return applyValues(template, done).map(exKey).join(';') !== cur || done.map(exKey).join(';') !== cur;
}
