import { create } from 'zustand';

import { today } from '@/lib/dates';

/** Day currently shown on the Diet tab (shared with add/review screens). */
export const useDietDay = create<{ day: string; setDay: (d: string) => void }>()((set) => ({
  day: today(),
  setDay: (day) => set({ day }),
}));
