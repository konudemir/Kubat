/** Workout writes (offline queue). */
import { remove, save } from '@/lib/db';
import type { SetRow, TemplateExerciseRow, TemplateRow, WorkoutExerciseRow, WorkoutRow } from '@/lib/db-types';
import { newId } from '@/lib/id';
import { queryClient } from '@/lib/query';
import { currentUserId } from '@/lib/session';
import { supabase } from '@/lib/supabase';
import { missingStarters, stableUuid, starterSets } from '../logic/starterTemplates';
import { historicBest, prIndex, totalVolume } from '../logic/strength';
import type { ActiveExercise, ActiveWorkout, Exercise, TemplateSet } from '../types';

const now = () => new Date().toISOString();
const uid = () => currentUserId() ?? '';

export type FinishSummary = {
  workoutId: string;
  durationSeconds: number;
  volumeKg: number;
  sets: number;
  prs: { exercise: string; weightKg: number; reps: number }[];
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

/** Save the active workout (done sets only). Returns a summary for the finish screen. */
export async function finishWorkout(w: ActiveWorkout): Promise<FinishSummary> {
  const endedAt = w.durationOverride ? w.startedAt + w.durationOverride * 1000 : Date.now();
  const startedIso = new Date(w.startedAt).toISOString();
  const exercises = w.exercises.filter((e) => e.sets.some((s) => s.done));
  const prs: FinishSummary['prs'] = [];
  const exRows: WorkoutExerciseRow[] = [];
  const setRows: SetRow[] = [];

  for (const [i, ex] of exercises.entries()) {
    const weId = newId();
    exRows.push({
      id: weId,
      user_id: uid(),
      workout_id: w.id,
      exercise_id: ex.exerciseId,
      exercise_name: ex.name,
      position: i,
      notes: ex.notes.trim() || null,
      rest_seconds: ex.restSeconds,
      created_at: now(),
      updated_at: now(),
    });
    const done = ex.sets.filter((s) => s.done);
    const doneLite = done.map((s) => ({ weight_kg: s.weightKg ?? 0, reps: s.reps ?? 0, set_type: s.type }));
    const hist = (await historyFor(ex.exerciseId)).filter((s) => s.workout_id !== w.id);
    const pr = prIndex(doneLite, historicBest(hist.map((h) => ({ weight_kg: Number(h.weight_kg), reps: h.reps, set_type: h.set_type }))));
    if (pr >= 0) prs.push({ exercise: ex.name, weightKg: doneLite[pr].weight_kg, reps: doneLite[pr].reps });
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
    name: w.name.trim() || 'Workout',
    notes: w.notes.trim() || null,
    started_at: startedIso,
    ended_at: new Date(endedAt).toISOString(),
    duration_seconds: duration,
    total_volume_kg: volume,
    total_sets: setRows.length,
    pr_count: prs.length,
    created_at: now(),
    updated_at: now(),
  };
  save('workouts', workout);
  save('workout_exercises', exRows);
  save('sets', setRows);
  if (w.templateId) {
    const t = queryClient.getQueryData<TemplateRow[]>(['workout_templates', 'all'])?.find((x) => x.id === w.templateId);
    if (t) save('workout_templates', { ...t, last_used_at: now() });
  }
  return { workoutId: w.id, durationSeconds: duration, volumeKg: volume, sets: setRows.length, prs };
}

export function deleteWorkout(id: string, exRows: WorkoutExerciseRow[], setRows: SetRow[]) {
  remove('sets', setRows.filter((s) => s.workout_id === id).map((s) => s.id));
  remove('workout_exercises', exRows.filter((e) => e.workout_id === id).map((e) => e.id));
  remove('workouts', id);
}

// ---- templates ----------------------------------------------------------------
export type TemplateDraftExercise = { key: string; exerciseId: string; name: string; restSeconds: number | null; sets: TemplateSet[]; notes: string };

export function saveTemplate(tpl: Partial<TemplateRow> & { name: string }, exercises: TemplateDraftExercise[], oldRows: TemplateExerciseRow[], position = 0): string {
  const id = tpl.id ?? newId();
  save('workout_templates', {
    id,
    user_id: uid(),
    name: tpl.name.trim() || 'Template',
    notes: tpl.notes ?? null,
    position: tpl.position ?? position,
    last_used_at: tpl.last_used_at ?? null,
    archived_at: tpl.archived_at ?? null,
    created_at: tpl.created_at ?? now(),
    updated_at: now(),
  });
  remove('template_exercises', oldRows.filter((r) => r.template_id === id).map((r) => r.id));
  save(
    'template_exercises',
    exercises.map((e, i) => ({
      id: newId(),
      user_id: uid(),
      template_id: id,
      exercise_id: e.exerciseId,
      exercise_name: e.name,
      position: i,
      sets: e.sets,
      rest_seconds: e.restSeconds,
      notes: e.notes.trim() || null,
      created_at: now(),
      updated_at: now(),
    })),
  );
  return id;
}

export function deleteTemplate(t: TemplateRow, rows: TemplateExerciseRow[]) {
  remove('template_exercises', rows.filter((r) => r.template_id === t.id).map((r) => r.id));
  remove('workout_templates', t.id);
}

/** Archive (hide in the "Archived" section) or restore a template. */
export function setTemplateArchived(t: TemplateRow, archived: boolean) {
  save('workout_templates', { ...t, archived_at: archived ? now() : null });
}

export function duplicateTemplate(t: TemplateRow, rows: TemplateExerciseRow[], position: number) {
  return saveTemplate(
    { name: `${t.name} (copy)`, notes: t.notes, position },
    rows.filter((r) => r.template_id === t.id).map(templateRowToDraft),
    [],
  );
}

export function templateRowToDraft(r: TemplateExerciseRow): TemplateDraftExercise {
  const sets = Array.isArray(r.sets) ? (r.sets as TemplateSet[]) : [];
  return { key: r.id, exerciseId: r.exercise_id, name: r.exercise_name, restSeconds: r.rest_seconds, sets: sets.length ? sets : [{ reps: null, weight_kg: null }], notes: r.notes ?? '' };
}

/** Template -> active workout exercises (targets prefilled). */
export function templateToActive(rows: TemplateExerciseRow[]): ActiveExercise[] {
  return rows.map((r) => {
    const d = templateRowToDraft(r);
    return {
      id: newId(),
      exerciseId: d.exerciseId,
      name: d.name,
      notes: d.notes,
      restSeconds: d.restSeconds,
      sets: d.sets.map((s) => ({ id: newId(), weightKg: s.weight_kg, reps: s.reps, done: false, type: 'normal' as const })),
    };
  });
}

/** A finished workout -> template drafts ("Save as template"). */
export function workoutToTemplate(exRows: WorkoutExerciseRow[], setRows: SetRow[]): TemplateDraftExercise[] {
  return exRows.map((e) => ({
    key: e.id,
    exerciseId: e.exercise_id,
    name: e.exercise_name,
    restSeconds: e.rest_seconds,
    notes: e.notes ?? '',
    sets: setRows.filter((s) => s.workout_exercise_id === e.id).map((s) => ({ reps: s.reps, weight_kg: Number(s.weight_kg) })),
  }));
}

/** A finished workout -> active exercises ("Repeat workout"). */
export function workoutToActive(exRows: WorkoutExerciseRow[], setRows: SetRow[]): ActiveExercise[] {
  return exRows.map((e) => ({
    id: newId(),
    exerciseId: e.exercise_id,
    name: e.exercise_name,
    notes: '',
    restSeconds: e.rest_seconds,
    sets: setRows
      .filter((s) => s.workout_exercise_id === e.id)
      .map((s) => ({ id: newId(), weightKg: Number(s.weight_kg), reps: s.reps, done: false, type: (s.set_type as 'normal') ?? 'normal' })),
  }));
}

// ---- custom exercises -------------------------------------------------------------
export function saveCustomExercise(e: Omit<Exercise, 'custom' | 'id' | 'category'> & { id?: string }): string {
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
    notes: null,
    created_at: now(),
    updated_at: now(),
  });
  return id;
}

export function deleteCustomExercise(id: string) {
  remove('exercises', id);
}

/** Create the missing default Push/Pull/Legs templates with stable ids (safe to repeat on any device). */
export function seedStarterTemplates(userId: string, existing: readonly TemplateRow[]): number {
  const missing = missingStarters(existing, userId);
  let pos = existing.reduce((m, t) => Math.max(m, t.position + 1), 0);
  for (const t of missing) {
    const tplId = stableUuid(`${userId}:tpl:${t.key}`);
    save('workout_templates', { id: tplId, user_id: userId, name: t.name, notes: t.notes, position: pos++, last_used_at: null, archived_at: null, created_at: now(), updated_at: now() });
    save(
      'template_exercises',
      t.exercises.map((e, i) => ({
        id: stableUuid(`${userId}:tpl:${t.key}:${i}`),
        user_id: userId,
        template_id: tplId,
        exercise_id: e.exerciseId,
        exercise_name: e.name,
        position: i,
        sets: starterSets(e),
        rest_seconds: e.restSeconds,
        notes: null,
        created_at: now(),
        updated_at: now(),
      })),
    );
  }
  return missing.length;
}
