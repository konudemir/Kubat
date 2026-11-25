import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { zustandStorage } from '@/lib/storage';
import type { WeightUnit } from '@/lib/units';
import { DEFAULT_PLATES, type PlateSetup } from '../logic/plates';

/** The gym's bar and plates, per weight unit (device-only equipment preference, kept on sign-out like units). */
type PlatePrefs = {
  setups: Record<WeightUnit, PlateSetup>;
  setBar: (unit: WeightUnit, bar: number) => void;
  togglePlate: (unit: WeightUnit, plate: number) => void;
  reset: (unit: WeightUnit) => void;
};

export const usePlatePrefs = create<PlatePrefs>()(
  persist(
    (set) => ({
      setups: DEFAULT_PLATES,
      setBar: (unit, bar) => set((s) => ({ setups: { ...s.setups, [unit]: { ...s.setups[unit], bar } } })),
      togglePlate: (unit, plate) =>
        set((s) => {
          const cur = s.setups[unit].plates;
          const plates = cur.includes(plate) ? cur.filter((p) => p !== plate) : [...cur, plate].sort((a, b) => b - a);
          return { setups: { ...s.setups, [unit]: { ...s.setups[unit], plates } } };
        }),
      reset: (unit) => set((s) => ({ setups: { ...s.setups, [unit]: DEFAULT_PLATES[unit] } })),
    }),
    { name: 'kubat-plate-prefs', storage: zustandStorage },
  ),
);
