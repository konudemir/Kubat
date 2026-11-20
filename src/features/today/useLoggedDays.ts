import { useMemo } from 'react';

import { useEntries, useWater, useWeighIns } from '@/features/diet/api/queries';
import { useWorkouts } from '@/features/workouts/api/queries';
import { today } from '@/lib/dates';
import { loggedDaySet } from './logic/today';

/** Days (>= from) with any log: meal, water, weigh-in or workout. */
export function useLoggedDays(from: string): { days: Set<string>; loading: boolean } {
  const t = today();
  const entries = useEntries(from, t);
  const water = useWater(from, t);
  const weigh = useWeighIns();
  const workouts = useWorkouts();
  const days = useMemo(
    () =>
      loggedDaySet([
        { dates: (entries.data ?? []).map((e) => e.date) },
        { dates: (water.data ?? []).map((w) => w.date) },
        { dates: (weigh.data ?? []).map((w) => w.date).filter((d) => d >= from) },
        { isoTimes: (workouts.data ?? []).map((w) => w.started_at) },
      ]),
    [entries.data, water.data, weigh.data, workouts.data, from],
  );
  return { days, loading: entries.isLoading || workouts.isLoading };
}
