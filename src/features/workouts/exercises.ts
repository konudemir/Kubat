import { useMemo } from 'react';

import { fetchAll, useRows } from '@/lib/db';
import type { ExerciseRow } from '@/lib/db-types';
import { supabase } from '@/lib/supabase';
import { ALL_BUILTIN_EXERCISES } from './data';
import { asTracking } from './logic/tracking';
import type { Exercise, Tracking } from './types';
import { queryClient } from '@/lib/query';

const BUILTIN: Exercise[] = ALL_BUILTIN_EXERCISES.map((e) => ({
  id: e.id,
  name: e.name,
  equipment: e.equipment,
  category: e.category,
  primaryMuscles: e.primaryMuscles,
  secondaryMuscles: e.secondaryMuscles,
  instructions: e.instructions,
  custom: false,
  tracking: e.tracking ?? 'weight_reps',
  tips: e.tips ?? [],
  mistakes: e.mistakes ?? [],
  level: e.level,
}));

const BUILTIN_BY_ID = new Map(BUILTIN.map((e) => [e.id, e]));

/** Bundled exercise by id (no hooks). */
export const builtinExercise = (id: string): Exercise | undefined => BUILTIN_BY_ID.get(id);

/**
 * How sets of an exercise are logged, outside React: bundled data, else the
 * cached custom exercises, else weight × reps.
 */
export function trackingFor(id: string): Tracking {
  const b = BUILTIN_BY_ID.get(id);
  if (b) return b.tracking;
  const custom = queryClient.getQueryData<ExerciseRow[]>(['exercises', 'all'])?.find((r) => r.id === id);
  return asTracking(custom?.tracking);
}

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
    tracking: asTracking(r.tracking),
    tips: [],
    mistakes: [],
  };
}

export function useCustomExercises() {
  return useRows({
    table: 'exercises',
    key: ['all'],
    fetch: () => fetchAll<ExerciseRow>((f, tv) => supabase.from('exercises').select('*').order('name').range(f, tv)),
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

export { EQUIPMENT, MUSCLES } from './data/taxonomy';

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
