import { useMemo } from 'react';

import { fetchAll, useRows } from '@/lib/db';
import type { ExerciseRow } from '@/lib/db-types';
import { supabase } from '@/lib/supabase';
import { BUILTIN_EXERCISES, EXERCISE_IMAGES } from './data/exercises.generated';
import type { Exercise } from './types';

export { EXERCISE_IMAGES };

const BUILTIN: Exercise[] = BUILTIN_EXERCISES.map((e) => ({
  id: e.id,
  name: e.name,
  equipment: e.equipment,
  category: e.category,
  primaryMuscles: e.primaryMuscles,
  secondaryMuscles: e.secondaryMuscles,
  instructions: e.instructions,
  custom: false,
}));

export function customToExercise(r: ExerciseRow): Exercise {
  return {
    id: r.id,
    name: r.name,
    equipment: r.equipment,
    category: r.category,
    primaryMuscles: r.primary_muscles,
    secondaryMuscles: r.secondary_muscles,
    instructions: r.instructions,
    custom: true,
  };
}

export function useCustomExercises() {
  return useRows({
    table: 'exercises',
    key: ['all'],
    fetch: () => fetchAll<ExerciseRow>((f, t) => supabase.from('exercises').select('*').order('name').range(f, t)),
    match: () => true,
    sort: (a, b) => a.name.localeCompare(b.name),
  });
}

/** All exercises (bundled + custom), sorted by name. */
export function useExerciseLibrary(): { list: Exercise[]; byId: Map<string, Exercise>; loading: boolean } {
  const custom = useCustomExercises();
  return useMemo(() => {
    const list = [...BUILTIN, ...(custom.data ?? []).map(customToExercise)].sort((a, b) => a.name.localeCompare(b.name));
    return { list, byId: new Map(list.map((e) => [e.id, e])), loading: custom.isLoading };
  }, [custom.data, custom.isLoading]);
}

export const MUSCLES = [
  'chest',
  'shoulders',
  'triceps',
  'biceps',
  'forearms',
  'lats',
  'middle back',
  'lower back',
  'traps',
  'abdominals',
  'quadriceps',
  'hamstrings',
  'glutes',
  'calves',
  'adductors',
  'abductors',
  'neck',
];

export const EQUIPMENT = ['barbell', 'dumbbell', 'cable', 'machine', 'body only', 'kettlebells', 'bands', 'e-z curl bar', 'other'];

/** Pure filter used by the library screen. */
export function filterExercises(list: readonly Exercise[], q: string, muscle: string | null, equipment: string | null): Exercise[] {
  const query = q.trim().toLowerCase();
  return list.filter(
    (e) =>
      (!query || e.name.toLowerCase().includes(query) || e.primaryMuscles.some((m) => m.includes(query))) &&
      (!muscle || e.primaryMuscles.includes(muscle) || e.secondaryMuscles.includes(muscle)) &&
      (!equipment || e.equipment === equipment),
  );
}

export const titleCase = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());
