import { useMemo } from 'react';

import { addDays } from '@/lib/dates';
import { useSetsBetween, useWorkouts } from './api/queries';
import { useExerciseLibrary } from './exercises';
import { coreWorkoutIds } from './logic/core';

/** Ids of core workouts (`logic/core.ts`) in [start, end] (± a day for workouts across midnight). */
export function useCoreWorkoutIds(start: string, end: string): Set<string> {
  const sets = useSetsBetween(addDays(start, -1), addDays(end, 1));
  const workouts = useWorkouts();
  const { byId } = useExerciseLibrary();
  return useMemo(() => coreWorkoutIds(sets.data ?? [], (id) => byId.get(id), workouts.data), [sets.data, workouts.data, byId]);
}
