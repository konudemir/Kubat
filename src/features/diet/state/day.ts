import { create } from 'zustand';

import { today } from '@/lib/dates';

/** Day currently shown on the Diet tab (shared with add/review screens). `dir` = last change direction (for slide animations). */
export const useDietDay = create<{ day: string; dir: 1 | -1; setDay: (d: string) => void }>()((set) => ({
  day: today(),
  dir: 1,
  setDay: (day) => set((s) => (day === s.day ? s : { day, dir: day > s.day ? 1 : -1 })),
}));
