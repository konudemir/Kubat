import { useMemo } from 'react';

import { coreWorkoutIds } from '@/features/burn/logic/strength';
import { addDays } from '@/lib/dates';
import { useSetsBetween } from './api/queries';
import { useExerciseLibrary } from './exercises';

/** Ids of core workouts (> 80 % of working sets train the abs) in [start, end] (± a day for workouts across midnight). */
export function useCoreWorkoutIds(start: string, end: string): Set<string> {
  const sets = useSetsBetween(addDays(start, -1), addDays(end, 1));
  const { byId } = useExerciseLibrary();
  return useMemo(() => coreWorkoutIds(sets.data ?? [], (id) => byId.get(id)), [sets.data, byId]);
}
