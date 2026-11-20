import { getLocales } from 'expo-localization';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { zustandStorage } from './storage';
import { defaultUnitsForRegion, type Units } from './units';

export type ThemePref = 'system' | 'light' | 'dark';

export type DietTargets = {
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
};

export type SettingsState = {
  /** Display name ("Demir"); empty = derived from the e-mail. */
  name: string;
  units: Units;
  theme: ThemePref;
  targets: DietTargets;
  waterGoalMl: number;
  defaultRestSeconds: number;
  keepAwakeOnRun: boolean;
  /** Set once the profile row was pulled from Supabase for this user. */
  hydratedForUser: string | null;
  set: (patch: Partial<Omit<SettingsState, 'set' | 'reset'>>) => void;
  reset: () => void;
};

function initialUnits(): Units {
  try {
    return defaultUnitsForRegion(getLocales()[0]?.regionCode);
  } catch {
    return defaultUnitsForRegion(null);
  }
}

const defaults = () => ({
  name: '',
  units: initialUnits(),
  theme: 'dark' as ThemePref,
  targets: { calories: 2200, protein_g: 150, carbs_g: 230, fat_g: 70 },
  waterGoalMl: 2500,
  defaultRestSeconds: 120,
  keepAwakeOnRun: true,
  hydratedForUser: null as string | null,
});

/** Local, persisted user settings (mirrored to the `profiles` table). */
export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      ...defaults(),
      set: (patch) => set(patch),
      reset: () => set(defaults()),
    }),
    { name: 'kubat-settings', storage: zustandStorage, version: 1 },
  ),
);
