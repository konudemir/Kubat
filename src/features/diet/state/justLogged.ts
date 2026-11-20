import { create } from 'zustand';

/** The meal entry logged last (for the "lands in its slot" highlight). */
export const useJustLogged = create<{ id: string | null; at: number; set: (id: string) => void }>()((set) => ({
  id: null,
  at: 0,
  set: (id) => set({ id, at: Date.now() }),
}));

/** True for ~5 s after an entry was logged. */
export function isFresh(id: string, s: { id: string | null; at: number }): boolean {
  return s.id === id && Date.now() - s.at < 5000;
}
