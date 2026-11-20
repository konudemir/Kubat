import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { zustandStorage } from '@/lib/storage';

/** Per-exercise default rest seconds (synced into profiles.exercise_rest). */
type RestPrefs = {
  byExercise: Record<string, number>;
  setRest: (exerciseId: string, seconds: number) => void;
};

export const useRestPrefs = create<RestPrefs>()(
  persist(
    (set) => ({
      byExercise: {},
      setRest: (exerciseId, seconds) => set((s) => ({ byExercise: { ...s.byExercise, [exerciseId]: seconds } })),
    }),
    { name: 'kubat-rest-prefs', storage: zustandStorage },
  ),
);
