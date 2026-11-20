import { create } from 'zustand';

import type { Exercise } from '../types';

/**
 * In-memory callback for the exercise library in "pick" mode.
 * Caller: setPicker(cb); router.push('/exercises?pick=1'). Library calls cb.
 */
export const useExercisePicker = create<{ onPick: ((e: Exercise) => void) | null; setPicker: (cb: ((e: Exercise) => void) | null) => void }>()((set) => ({
  onPick: null,
  setPicker: (cb) => set({ onPick: cb }),
}));
