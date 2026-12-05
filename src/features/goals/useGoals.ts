import { useMemo } from 'react';

import { useSettings } from '@/lib/settings';
import { goalsFromSettings, type Goals } from './logic';

/** Current goals (targets, water, workouts/week, on-target range, water buttons). */
export function useGoals(): Goals {
  const targets = useSettings((s) => s.targets);
  const waterGoalMl = useSettings((s) => s.waterGoalMl);
  const workoutsPerWeek = useSettings((s) => s.workoutsPerWeek);
  const splitCore = useSettings((s) => s.splitCore);
  const coreWorkoutsPerWeek = useSettings((s) => s.coreWorkoutsPerWeek);
  const onTargetPct = useSettings((s) => s.onTargetPct);
  const waterPresetsMl = useSettings((s) => s.waterPresetsMl);
  const water = useSettings((s) => s.units.water);
  return useMemo(
    () => goalsFromSettings({ targets, waterGoalMl, workoutsPerWeek, splitCore, coreWorkoutsPerWeek, onTargetPct, waterPresetsMl, units: { water } }),
    [targets, waterGoalMl, workoutsPerWeek, splitCore, coreWorkoutsPerWeek, onTargetPct, waterPresetsMl, water],
  );
}
