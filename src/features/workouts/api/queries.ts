import { fetchAll, unwrap, useRows } from '@/lib/db';
import { addDays, fromDay } from '@/lib/dates';
import type { SetRow, TemplateExerciseRow, TemplateRow, WorkoutExerciseRow, WorkoutRow } from '@/lib/db-types';
import { supabase } from '@/lib/supabase';

const byPos = (a: { position: number }, b: { position: number }) => a.position - b.position;

export function useWorkouts() {
  return useRows({
    table: 'workouts',
    key: ['all'],
    fetch: () => fetchAll<WorkoutRow>((f, tv) => supabase.from('workouts').select('*').order('started_at', { ascending: false }).range(f, tv)),
    match: () => true,
    sort: (a, b) => b.started_at.localeCompare(a.started_at),
  });
}

export function useWorkoutExercises(workoutId: string) {
  return useRows({
    table: 'workout_exercises',
    key: ['workout', workoutId],
    fetch: async () => unwrap(await supabase.from('workout_exercises').select('*').eq('workout_id', workoutId).order('position')),
    match: (r) => r.workout_id === workoutId,
    sort: byPos,
  });
}

export function useWorkoutSets(workoutId: string) {
  return useRows({
    table: 'sets',
    key: ['workout', workoutId],
    fetch: async () => unwrap(await supabase.from('sets').select('*').eq('workout_id', workoutId).order('position')),
    match: (r) => r.workout_id === workoutId,
    sort: byPos,
  });
}

/** All completed sets for one exercise (history, previous values, PRs, chart). */
export function useExerciseSets(exerciseId: string) {
  return useRows({
    table: 'sets',
    key: ['exercise', exerciseId],
    fetch: () =>
      fetchAll<SetRow>((f, tv) =>
        supabase.from('sets').select('*').eq('exercise_id', exerciseId).eq('done', true).order('performed_at', { ascending: false }).range(f, tv),
      ),
    match: (r) => r.exercise_id === exerciseId && r.done,
    sort: (a, b) => b.performed_at.localeCompare(a.performed_at) || a.position - b.position,
  });
}

export function useTemplates() {
  return useRows({
    table: 'workout_templates',
    key: ['all'],
    fetch: () => fetchAll<TemplateRow>((f, tv) => supabase.from('workout_templates').select('*').order('position').range(f, tv)),
    match: () => true,
    sort: (a, b) => a.position - b.position || a.name.localeCompare(b.name),
  });
}

export function useTemplateExercises() {
  return useRows({
    table: 'template_exercises',
    key: ['all'],
    fetch: () => fetchAll<TemplateExerciseRow>((f, tv) => supabase.from('template_exercises').select('*').order('position').range(f, tv)),
    match: () => true,
    sort: byPos,
  });
}

export type { WorkoutExerciseRow };

/** Most recent PR sets (any exercise) for Progress → Strength. */
export function usePRSets() {
  return useRows({
    table: 'sets',
    key: ['prs'],
    fetch: async () => unwrap(await supabase.from('sets').select('*').eq('is_pr', true).order('performed_at', { ascending: false }).limit(100)),
    match: (r) => r.is_pr,
    sort: (a, b) => b.performed_at.localeCompare(a.performed_at),
  });
}

/** Completed sets performed between two local days (inclusive): Progress → muscle volume, recap. */
export function useSetsBetween(start: string, end: string) {
  const from = fromDay(start).getTime();
  const to = fromDay(addDays(end, 1)).getTime();
  return useRows({
    table: 'sets',
    key: ['range', start, end],
    fetch: () =>
      fetchAll<SetRow>((f, tv) =>
        supabase
          .from('sets')
          .select('*')
          .eq('done', true)
          .gte('performed_at', new Date(from).toISOString())
          .lt('performed_at', new Date(to).toISOString())
          .order('performed_at')
          .range(f, tv),
      ),
    match: (r) => {
      const ms = new Date(r.performed_at).getTime();
      return r.done && ms >= from && ms < to;
    },
    sort: (a, b) => a.performed_at.localeCompare(b.performed_at) || a.position - b.position,
  });
}
