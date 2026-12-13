/** Template writes + conversions between templates, saved workouts and the live editor (offline queue). */
import { remove, save } from '@/lib/db';
import type { SetRow, TemplateExerciseRow, TemplateRow, WorkoutExerciseRow } from '@/lib/db-types';
import { newId } from '@/lib/id';
import { currentUserId } from '@/lib/session';
import { missingStarters, stableUuid, starterSets, STARTER_TEMPLATES, STARTER_VERSION, type StarterTemplate } from '../logic/starterTemplates';
import { exerciseDisplayName, trackingFor } from '../exercises';
import { readAltList } from '../logic/alternatives';
import type { ActiveExercise, SetType, TemplateSet } from '../types';
import { t } from '@/lib/i18n';

const now = () => new Date().toISOString();
const uid = () => currentUserId() ?? '';

export type TemplateDraftExercise = { key: string; exerciseId: string; name: string; restSeconds: number | null; sets: TemplateSet[]; notes: string; supersetId?: string | null; /** Exercise ids to swipe to in a workout. */ alternatives?: string[] };

export const asSetType = (tv: string): SetType => (tv === 'warmup' || tv === 'drop' || tv === 'failure' ? tv : 'normal');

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
      alternatives: (e.alternatives ?? []).filter((a) => a !== e.exerciseId),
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
    alternatives: readAltList(r.alternatives),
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
      baseId: d.exerciseId,
      templateAlts: d.alternatives ?? [],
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
    alternatives: [],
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
