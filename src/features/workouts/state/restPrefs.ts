import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { zustandStorage } from '@/lib/storage';

/**
 * Per-exercise preferences, synced into profiles: default rest seconds (`exercise_rest`)
 * and the exercise's own alternatives to swipe to in a workout (`exercise_alternatives`).
 */
type RestPrefs = {
  byExercise: Record<string, number>;
  altsByExercise: Record<string, string[]>;
  setRest: (exerciseId: string, seconds: number) => void;
  setAlternatives: (exerciseId: string, ids: string[]) => void;
};

export const useRestPrefs = create<RestPrefs>()(
  persist(
    (set) => ({
      byExercise: {},
      altsByExercise: {},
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
