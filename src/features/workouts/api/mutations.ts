/** Workout writes (offline queue). */
import { remove, save } from '@/lib/db';
import type { SetRow, TemplateExerciseRow, TemplateRow, WorkoutExerciseRow, WorkoutRow } from '@/lib/db-types';
import { newId } from '@/lib/id';
import { queryClient } from '@/lib/query';
import { currentUserId } from '@/lib/session';
import { supabase } from '@/lib/supabase';
import { missingStarters, stableUuid, starterSets, STARTER_TEMPLATES, STARTER_VERSION, type StarterTemplate } from '../logic/starterTemplates';
import { exerciseDisplayName, trackingFor } from '../exercises';
import { totalVolume } from '../logic/strength';
import { bestScore, prIndexFor, setLabel } from '../logic/tracking';
import type { ActiveExercise, ActiveWorkout, Exercise, SetType, TemplateSet, Tracking } from '../types';
import type { DistanceUnit, WeightUnit } from '@/lib/units';
import { t } from '@/lib/i18n';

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
  const exercises = w.exercises.filter((e) => e.sets.some((s) => s.done));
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
    if (pr >= 0) prs.push({ exercise: ex.name, label: setLabel(tracking, values[pr], units.weight, units.distance) });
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

const asSetType = (tv: string): SetType => (tv === 'warmup' || tv === 'drop' || tv === 'failure' ? tv : 'normal');

export function deleteWorkout(id: string, exRows: WorkoutExerciseRow[], setRows: SetRow[]) {
  remove('sets', setRows.filter((s) => s.workout_id === id).map((s) => s.id));
  remove('workout_exercises', exRows.filter((e) => e.workout_id === id).map((e) => e.id));
  remove('workouts', id);
}

// ---- templates ----------------------------------------------------------------
export type TemplateDraftExercise = { key: string; exerciseId: string; name: string; restSeconds: number | null; sets: TemplateSet[]; notes: string; supersetId?: string | null };

export function saveTemplate(tpl: Partial<TemplateRow> & { name: string }, exercises: TemplateDraftExercise[], oldRows: TemplateExerciseRow[], position = 0): string {
  const id = tpl.id ?? newId();
  save('workout_templates', {
    id,
    user_id: uid(),
    name: tpl.name.trim() || t('Template'),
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
      superset_group: e.supersetId ?? null,
      created_at: now(),
      updated_at: now(),
    })),
  );
  return id;
}

export function deleteTemplate(tv: TemplateRow, rows: TemplateExerciseRow[]) {
  remove('template_exercises', rows.filter((r) => r.template_id === tv.id).map((r) => r.id));
  remove('workout_templates', tv.id);
}

/** Archive (hide in the "Archived" section) or restore a template. */
export function setTemplateArchived(tv: TemplateRow, archived: boolean) {
  save('workout_templates', { ...tv, archived_at: archived ? now() : null });
}

export function duplicateTemplate(tv: TemplateRow, rows: TemplateExerciseRow[], position: number) {
  return saveTemplate(
    { name: t('{name} (copy)', { name: tv.name }), notes: tv.notes, position },
    rows.filter((r) => r.template_id === tv.id).map(templateRowToDraft),
    [],
  );
}

export function templateRowToDraft(r: TemplateExerciseRow): TemplateDraftExercise {
  const sets = Array.isArray(r.sets) ? (r.sets as TemplateSet[]) : [];
  return {
    key: r.id,
    exerciseId: r.exercise_id,
    name: exerciseDisplayName(r.exercise_id, r.exercise_name),
    restSeconds: r.rest_seconds,
    sets: sets.length ? sets : [{ reps: null, weight_kg: null }],
    notes: r.notes ?? '',
    supersetId: r.superset_group ?? null,
  };
}

/** A template/history set → a fresh (not done) live set. */
function toActiveSet(s: TemplateSet): ActiveExercise['sets'][number] {
  return { id: newId(), weightKg: s.weight_kg, reps: s.reps, durationSec: s.duration_seconds ?? null, distanceM: s.distance_m ?? null, done: false, type: asSetType(s.type ?? 'normal') };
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
      tracking: trackingFor(d.exerciseId),
      supersetId: d.supersetId ?? null,
      sets: d.sets.map(toActiveSet),
    };
  });
}

/** Done sets of a saved exercise → template sets (type, time and distance kept). */
const toTemplateSets = (rows: SetRow[]): TemplateSet[] =>
  rows.map((s) => ({
    reps: s.reps,
    weight_kg: Number(s.weight_kg),
    type: asSetType(s.set_type),
    duration_seconds: s.duration_seconds ?? null,
    distance_m: s.distance_m === null || s.distance_m === undefined ? null : Number(s.distance_m),
  }));

/** A finished workout -> template drafts ("Save as template"). */
export function workoutToTemplate(exRows: WorkoutExerciseRow[], setRows: SetRow[]): TemplateDraftExercise[] {
  return exRows.map((e) => ({
    key: e.id,
    exerciseId: e.exercise_id,
    name: exerciseDisplayName(e.exercise_id, e.exercise_name),
    restSeconds: e.rest_seconds,
    notes: e.notes ?? '',
    supersetId: e.superset_group ?? null,
    sets: toTemplateSets(setRows.filter((s) => s.workout_exercise_id === e.id).sort((a, b) => a.position - b.position)),
  }));
}

/** A finished workout -> active exercises ("Repeat workout"). */
export function workoutToActive(exRows: WorkoutExerciseRow[], setRows: SetRow[]): ActiveExercise[] {
  return exRows.map((e) => ({
    id: newId(),
    exerciseId: e.exercise_id,
    name: exerciseDisplayName(e.exercise_id, e.exercise_name),
    notes: '',
    restSeconds: e.rest_seconds,
    tracking: trackingFor(e.exercise_id),
    supersetId: e.superset_group ?? null,
    sets: toTemplateSets(setRows.filter((s) => s.workout_exercise_id === e.id).sort((a, b) => a.position - b.position)).map(toActiveSet),
  }));
}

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

/** Create the missing default Push/Pull/Legs templates with stable ids (safe to repeat on any device). */
function starterExerciseRows(userId: string, tplId: string, tv: StarterTemplate) {
  return tv.exercises.map((e, i) => ({
    id: stableUuid(`${userId}:tpl:${tv.key}:v${STARTER_VERSION}:${i}`),
    user_id: userId,
    template_id: tplId,
    exercise_id: e.exerciseId,
    exercise_name: e.name,
    position: i,
    sets: starterSets(e),
    rest_seconds: e.restSeconds,
    notes: null,
    superset_group: null,
    created_at: now(),
    updated_at: now(),
  }));
}

/**
 * Replace the exercises of the account's existing starter templates (found by
 * their stable ids) with the current STARTER_TEMPLATES contents. Names, notes
 * and positions of the templates are kept. Returns how many were upgraded.
 */
export function upgradeStarterTemplates(userId: string, templates: readonly TemplateRow[], exercises: readonly { id: string; template_id: string }[]): number {
  let n = 0;
  for (const tv of STARTER_TEMPLATES) {
    const tplId = stableUuid(`${userId}:tpl:${tv.key}`);
    const tpl = templates.find((x) => x.id === tplId);
    if (!tpl) continue;
    const old = exercises.filter((e) => e.template_id === tplId).map((e) => e.id);
    if (old.length) remove('template_exercises', old);
    save('template_exercises', starterExerciseRows(userId, tplId, tv));
    save('workout_templates', { ...tpl, updated_at: now() });
    n++;
  }
  return n;
}

export function seedStarterTemplates(userId: string, existing: readonly TemplateRow[]): number {
  const missing = missingStarters(existing, userId);
  let pos = existing.reduce((m, tv) => Math.max(m, tv.position + 1), 0);
  for (const tv of missing) {
    const tplId = stableUuid(`${userId}:tpl:${tv.key}`);
    save('workout_templates', { id: tplId, user_id: userId, name: tv.name, notes: tv.notes, position: pos++, last_used_at: null, archived_at: null, created_at: now(), updated_at: now() });
    save('template_exercises', starterExerciseRows(userId, tplId, tv));
  }
  return missing.length;
}

