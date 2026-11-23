import { create } from 'zustand';

import { today } from '@/lib/dates';

/**
 * Day currently shown on the Diet tab (shared with add/review screens).
 * `dir` = last change direction (slide animations). `followsToday` = the user
 * is on "today", so it rolls over at midnight (see `rollToToday`).
 */
export const useDietDay = create<{ day: string; dir: 1 | -1; followsToday: boolean; setDay: (d: string) => void; rollToToday: (tv: string) => void }>()((set) => ({
  day: today(),
  dir: 1,
  followsToday: true,
  setDay: (day) => set((s) => (day === s.day ? s : { day, dir: day > s.day ? 1 : -1, followsToday: day === today() })),
  rollToToday: (tv) => set((s) => (s.followsToday && s.day !== tv ? { day: tv, dir: 1 } : s)),
}));
