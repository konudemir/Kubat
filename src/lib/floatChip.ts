import { create } from 'zustand';

type Chip = { id: number; text: string };
let n = 1;

/** "+520 kcal" chips that float up toward the calorie ring after a quick log. */
export const useFloatChips = create<{ chips: Chip[]; show: (text: string) => void; done: (id: number) => void }>()((set) => ({
  chips: [],
  show: (text) => set((s) => ({ chips: [...s.chips.slice(-2), { id: n++, text }] })),
  done: (id) => set((s) => ({ chips: s.chips.filter((c) => c.id !== id) })),
}));

export const floatChip = (text: string) => useFloatChips.getState().show(text);
