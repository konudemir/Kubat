/** Workout writes (offline queue). */
import { remove, save } from '@/lib/db';
import type { SetRow, TemplateRow, WorkoutExerciseRow, WorkoutRow } from '@/lib/db-types';
import { newId } from '@/lib/id';
import { queryClient } from '@/lib/query';
import { currentUserId } from '@/lib/session';
import { supabase } from '@/lib/supabase';
import { exerciseDisplayName, weightUnitFor } from '../exercises';
import { expandAlternatives } from '../logic/alternatives';
import { totalVolume } from '../logic/strength';
import { bestScore, prIndexFor, setLabel } from '../logic/tracking';
import type { ActiveWorkout, Exercise, Tracking } from '../types';
import type { DistanceUnit, WeightUnit } from '@/lib/units';
import { t } from '@/lib/i18n';
import { asSetType } from './templates';

export * from './templates';

const now = () => new Date().toISOString();
const uid = () => currentUserId() ?? '';

export type FinishSummary = {
  workoutId: string;
  durationSeconds: number;
  volumeKg: number;
  sets: number;
  /** label = "100 kg × 5", "1:30", "5.00 km · 30:00" (in the user's units at save time). */
  prs: { exercise: string; label: string; weightKg?: number; reps?: number }[];
  edited?: boolean;
};

/** Historic done sets for an exercise: from cache if present, else fetched (best effort). */
async function historyFor(exerciseId: string): Promise<SetRow[]> {
  const cached = queryClient.getQueryData<SetRow[]>(['sets', 'exercise', exerciseId]);
  if (cached) return cached;
  try {
    const { data } = await supabase.from('sets').select('*').eq('exercise_id', exerciseId).eq('done', true).limit(1000);
    return data ?? [];
  } catch {
    return [];
  }
}

/** Rows of a saved workout (cache first, then server). Used when an edited workout is saved again. */
async function savedRowsOf(workoutId: string): Promise<{ ex: WorkoutExerciseRow[]; sets: SetRow[]; workout: WorkoutRow | null }> {
  let ex = queryClient.getQueryData<WorkoutExerciseRow[]>(['workout_exercises', 'workout', workoutId]);
  let sets = queryClient.getQueryData<SetRow[]>(['sets', 'workout', workoutId]);
  const workout = queryClient.getQueryData<WorkoutRow[]>(['workouts', 'all'])?.find((x) => x.id === workoutId) ?? null;
  try {
    if (!ex) ex = (await supabase.from('workout_exercises').select('*').eq('workout_id', workoutId)).data ?? [];
    if (!sets) sets = (await supabase.from('sets').select('*').eq('workout_id', workoutId)).data ?? [];
  } catch {
    // offline: work with what's cached
  }
  return { ex: ex ?? [], sets: sets ?? [], workout };
}

/**
 * Save the active workout (done sets only). Returns a summary for the finish
 * screen. Editing a finished workout (w.editing) keeps its id, removes the
 * exercises/sets that were deleted and upserts the rest.
 */
export async function finishWorkout(w: ActiveWorkout, units: { weight: WeightUnit; distance: DistanceUnit } = { weight: 'kg', distance: 'km' }): Promise<FinishSummary> {
  const endedAt = w.durationOverride ? w.startedAt + w.durationOverride * 1000 : Date.now();
  const startedIso = new Date(w.startedAt).toISOString();
  const exercises = expandAlternatives(w.exercises).filter((e) => e.sets.some((s) => s.done));
  const prs: FinishSummary['prs'] = [];
  const exRows: WorkoutExerciseRow[] = [];
  const setRows: SetRow[] = [];
  const previous = w.editing ? await savedRowsOf(w.id) : null;

  for (const [i, ex] of exercises.entries()) {
    const tracking = ex.tracking ?? 'weight_reps';
    const weId = ex.id;
    exRows.push({
      id: weId,
      user_id: uid(),
      workout_id: w.id,
      exercise_id: ex.exerciseId,
      exercise_name: ex.name,
      position: i,
      notes: ex.notes.trim() || null,
      rest_seconds: ex.restSeconds,
      superset_group: ex.supersetId ?? null,
      created_at: previous?.ex.find((r) => r.id === weId)?.created_at ?? now(),
      updated_at: now(),
    });
    const done = ex.sets.filter((s) => s.done);
    const values = done.map((s) => ({ weight_kg: s.weightKg ?? 0, reps: s.reps ?? 0, duration_seconds: s.durationSec ?? null, distance_m: s.distanceM ?? null, set_type: s.type }));
    const hist = (await historyFor(ex.exerciseId)).filter((s) => s.workout_id !== w.id);
    const best = bestScore(
      tracking,
      hist.map((h) => ({ weight_kg: Number(h.weight_kg), reps: h.reps, duration_seconds: h.duration_seconds, distance_m: h.distance_m === null ? null : Number(h.distance_m), set_type: h.set_type })),
    );
    const pr = prIndexFor(tracking, values, best);
    if (pr >= 0) prs.push({ exercise: ex.name, label: setLabel(tracking, values[pr], weightUnitFor(ex.exerciseId, units.weight), units.distance) });
    done.forEach((s, j) =>
      setRows.push({
        id: s.id,
        user_id: uid(),
        workout_id: w.id,
        workout_exercise_id: weId,
        exercise_id: ex.exerciseId,
        position: j,
        weight_kg: s.weightKg ?? 0,
        reps: s.reps ?? 0,
        duration_seconds: s.durationSec ?? null,
        distance_m: s.distanceM ?? null,
        done: true,
        set_type: s.type,
        is_pr: j === pr,
        performed_at: startedIso,
        created_at: now(),
        updated_at: now(),
      }),
    );
  }

  const volume = totalVolume(setRows.map((s) => ({ weight_kg: Number(s.weight_kg), reps: s.reps, set_type: s.set_type })));
  const duration = Math.round((endedAt - w.startedAt) / 1000);
  const workout: WorkoutRow = {
    id: w.id,
    user_id: uid(),
    template_id: w.templateId,
    name: w.name.trim() || t('Workout'),
    notes: w.notes.trim() || null,
    started_at: startedIso,
    ended_at: new Date(endedAt).toISOString(),
    duration_seconds: duration,
    total_volume_kg: volume,
    total_sets: setRows.length,
    pr_count: prs.length,
    is_core: previous?.workout?.is_core ?? null,
    created_at: previous?.workout?.created_at ?? now(),
    updated_at: now(),
  };
  if (previous) {
    // Edited: drop what was removed (sets first, then their exercises), then upsert the rest.
    const keepSets = new Set(setRows.map((r) => r.id));
    const keepEx = new Set(exRows.map((r) => r.id));
    remove('sets', previous.sets.filter((r) => !keepSets.has(r.id)).map((r) => r.id));
    remove('workout_exercises', previous.ex.filter((r) => !keepEx.has(r.id)).map((r) => r.id));
  }
  save('workouts', workout);
  save('workout_exercises', exRows);
  save('sets', setRows);
  if (w.templateId && !w.editing) {
    const tv = queryClient.getQueryData<TemplateRow[]>(['workout_templates', 'all'])?.find((x) => x.id === w.templateId);
    if (tv) save('workout_templates', { ...tv, last_used_at: now() });
  }
  return { workoutId: w.id, durationSeconds: duration, volumeKg: volume, sets: setRows.length, prs, edited: !!w.editing };
}

/** A saved workout → the live editor (edit mode). Set and exercise ids are kept so saving updates them. */
export function workoutToEditable(w: WorkoutRow, exRows: WorkoutExerciseRow[], setRows: SetRow[], trackingOf: (exerciseId: string) => Tracking): ActiveWorkout {
  return {
    id: w.id,
    name: w.name,
    templateId: w.template_id,
    startedAt: new Date(w.started_at).getTime(),
    notes: w.notes ?? '',
    durationOverride: w.duration_seconds,
    editing: true,
    exercises: [...exRows]
      .sort((a, b) => a.position - b.position)
      .map((e) => ({
        id: e.id,
        exerciseId: e.exercise_id,
        name: exerciseDisplayName(e.exercise_id, e.exercise_name),
        notes: e.notes ?? '',
        restSeconds: e.rest_seconds,
        tracking: trackingOf(e.exercise_id),
        supersetId: e.superset_group ?? null,
        sets: setRows
          .filter((s) => s.workout_exercise_id === e.id)
          .sort((a, b) => a.position - b.position)
          .map((s) => ({
            id: s.id,
            weightKg: Number(s.weight_kg),
            reps: s.reps,
            durationSec: s.duration_seconds ?? null,
            distanceM: s.distance_m === null || s.distance_m === undefined ? null : Number(s.distance_m),
            done: true,
            type: asSetType(s.set_type),
          })),
      })),
  };
}


export function deleteWorkout(id: string, exRows: WorkoutExerciseRow[], setRows: SetRow[]) {
  remove('sets', setRows.filter((s) => s.workout_id === id).map((s) => s.id));
  remove('workout_exercises', exRows.filter((e) => e.workout_id === id).map((e) => e.id));
  remove('workouts', id);
}

// ---- templates ----------------------------------------------------------------

// ---- custom exercises -------------------------------------------------------------
export function saveCustomExercise(e: Pick<Exercise, 'name' | 'equipment' | 'primaryMuscles' | 'secondaryMuscles' | 'instructions'> & { id?: string; tracking?: Tracking }): string {
  const id = e.id ?? newId();
  save('exercises', {
    id,
    user_id: uid(),
    name: e.name.trim(),
    equipment: e.equipment,
    category: 'strength',
    primary_muscles: e.primaryMuscles,
    secondary_muscles: e.secondaryMuscles,
    instructions: e.instructions,
    tracking: e.tracking ?? 'weight_reps',
    notes: null,
    created_at: now(),
    updated_at: now(),
  });
  return id;
}

export function deleteCustomExercise(id: string) {
  remove('exercises', id);
}
