import { useCallback } from 'react';

import { useSettings } from '@/lib/settings';
import type { WeightUnit } from '@/lib/units';
import { builtinExercise, useCustomExercises } from './exercises';
import { defaultWeightUnit } from './logic/weightUnit';
import { useRestPrefs } from './state/restPrefs';

/** exercise id → the unit its weights are typed and shown in (the user's choice, else the default for its equipment). */
export function useUnitOf(): (exerciseId: string) => WeightUnit {
  const app = useSettings((s) => s.units.weight);
  const chosen = useRestPrefs((s) => s.unitByExercise);
  const custom = useCustomExercises().data;
  return useCallback((id) => chosen[id] ?? defaultWeightUnit(builtinExercise(id) ?? custom?.find((e) => e.id === id), app), [app, chosen, custom]);
}

export const useExerciseUnit = (exerciseId: string): WeightUnit => useUnitOf()(exerciseId);
