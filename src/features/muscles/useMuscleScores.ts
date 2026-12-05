import { useMemo } from 'react';

import { useSetsBetween } from '@/features/workouts/api/queries';
import { useExerciseLibrary } from '@/features/workouts/exercises';
import { daysBetween } from '@/lib/dates';
import { exerciseMuscles } from './logic/lookup';
import type { BodyMuscle } from './logic/regions';
import { scoreMuscles, type Level, type MuscleScore } from './logic/stimulus';

/**
 * Muscle scores for the completed sets between two local days (inclusive). `days` defaults
 * to the range length; with `fromFirstSet` (Progress "All") it runs from the first set instead.
 */
export function useMuscleScores(start: string, end: string, opts: { days?: number; fromFirstSet?: boolean } = {}) {
  const sets = useSetsBetween(start, end);
  const { byId } = useExerciseLibrary();
  return useMemo(() => {
    const first = opts.fromFirstSet ? (sets.data?.[0]?.performed_at.slice(0, 10) ?? end) : start;
    const days = opts.days ?? daysBetween(first < start ? start : first, end) + 1;
    const scores: MuscleScore[] = scoreMuscles(sets.data ?? [], (id) => exerciseMuscles(id, byId.get(id)), days);
    const levels: Partial<Record<BodyMuscle, Level>> = {};
    for (const s of scores) levels[s.muscle] = s.level;
    return { scores, levels, loading: sets.isLoading, empty: (sets.data ?? []).length === 0 };
  }, [sets.data, sets.isLoading, byId, start, end, opts.days, opts.fromFirstSet]);
}
