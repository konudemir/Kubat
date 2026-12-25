import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { zustandStorage } from '@/lib/storage';
import type { WeightUnit } from '@/lib/units';
import type { UnitMap } from '../logic/weightUnit';

/**
 * Per-exercise preferences, synced into profiles: default rest seconds (`exercise_rest`),
 * weight unit when it isn't the equipment's default (`exercise_units`) and the exercise's own alternatives to swipe to in a workout (`exercise_alternatives`).
 */
type RestPrefs = {
  byExercise: Record<string, number>;
  altsByExercise: Record<string, string[]>;
  unitByExercise: UnitMap;
  setRest: (exerciseId: string, seconds: number) => void;
  setAlternatives: (exerciseId: string, ids: string[]) => void;
  setUnit: (exerciseId: string, unit: WeightUnit) => void;
};

export const useRestPrefs = create<RestPrefs>()(
  persist(
    (set) => ({
      byExercise: {},
      altsByExercise: {},
      unitByExercise: {},
      setUnit: (exerciseId, unit) => set((s) => ({ unitByExercise: { ...s.unitByExercise, [exerciseId]: unit } })),
      setRest: (exerciseId, seconds) => set((s) => ({ byExercise: { ...s.byExercise, [exerciseId]: seconds } })),
      setAlternatives: (exerciseId, ids) =>
        set((s) => {
          const next = { ...s.altsByExercise };
          if (ids.length) next[exerciseId] = ids;
          else delete next[exerciseId];
          return { altsByExercise: next };
        }),
    }),
    { name: 'kubat-rest-prefs', storage: zustandStorage },
  ),
);
