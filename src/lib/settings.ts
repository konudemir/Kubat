import { getLocales } from 'expo-localization';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { zustandStorage } from './storage';
import { defaultUnitsForRegion, type Units } from './units';

export type ThemePref = 'light' | 'dark';

/** Reading the clipboard for AI meal answers: not asked yet / allowed / never. Device-only. */
export type ClipboardAccess = 'ask' | 'allow' | 'never';

export type DietTargets = {
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
};

export type MacroKey = 'protein_g' | 'carbs_g' | 'fat_g';
/** How macros follow the calorie goal: `locked` keep their grams, `split` = percent of the remaining calories (null = keep the current split). */
export type MacroPlan = { locked: MacroKey[]; split: Partial<Record<MacroKey, number>> | null };
export const EMPTY_MACRO_PLAN: MacroPlan = { locked: [], split: null };

/** Onboarding answers (metric). null = not answered. */
export type BodyProfile = {
  sex: 'male' | 'female' | null;
  birthYear: number | null;
  heightCm: number | null;
  goal: 'lose' | 'maintain' | 'gain' | null;
  goalWeightKg: number | null;
  pace: 'slow' | 'steady' | 'fast' | null;
  activity: 'sedentary' | 'light' | 'moderate' | 'active' | null;
};

/** Creatine setup answers (synced to profiles.creatine_*). `since` = day they started ('YYYY-MM-DD'). */
export type CreatineFrequency = 'daily' | 'most_days' | 'sometimes';
export type CreatineSetup = {
  setupDone: boolean;
  usedBefore: boolean | null;
  frequency: CreatineFrequency | null;
  doseG: number | null;
  since: string | null;
};
export const EMPTY_CREATINE: CreatineSetup = { setupDone: false, usedBefore: null, frequency: null, doseG: null, since: null };

/** Daily reminder at a time (local notification, device-only). */
export type WeighReminder = { enabled: boolean; hour: number; minute: number };
export type DailyReminder = WeighReminder;
/** Water reminders every `everyHours` from `startHour` to `endHour` (until the goal is reached). */
export type WaterReminder = { enabled: boolean; startHour: number; endHour: number; everyHours: number };
/** Whether the app may offer the weigh-in reminder: ask, asked "not now" (asks again after a week), never ask again, or done. */
export type ReminderAsk = 'ask' | 'later' | 'never' | 'done';

export const EMPTY_BODY: BodyProfile = { sex: null, birthYear: null, heightCm: null, goal: null, goalWeightKg: null, pace: null, activity: null };

export type SettingsState = {
  /** Setup flow finished (mirrors profiles.onboarding_completed). */
  onboardingDone: boolean;
  /** User id the default Push/Pull/Legs templates were seeded for (once per account per device). */
  starterTemplatesFor: string | null;
  /** `${userId}:${STARTER_VERSION}` once the starter templates were upgraded to that version. */
  starterTemplatesVersion: string | null;
  /** No profile row existed when this user first signed in on this device (brand-new account). */
  isNewAccount: boolean;
  body: BodyProfile;
  /** Display name ("Demir"); empty = derived from the e-mail. */
  name: string;
  units: Units;
  theme: ThemePref;
  targets: DietTargets;
  /** Locked macros + percent split (synced to profiles.macro_plan). */
  macroPlan: MacroPlan;
  waterGoalMl: number;
  /** Weekly workout goal (Workouts tab, Progress → Strength). */
  workoutsPerWeek: number;
  /** Track core workouts separately (calendar ring split + own weekly goal). Off = one combined goal. */
  splitCore: boolean;
  /** Weekly core-workout goal (only used when splitCore is on). */
  coreWorkoutsPerWeek: number;
  /** A day is "on target" when calories are within ± this percent of the goal. */
  onTargetPct: number;
  /** Water quick-add buttons in ml; null = 250/500 ml or 8/16 fl oz. */
  waterPresetsMl: { small: number; large: number } | null;
  defaultRestSeconds: number;
  creatine: CreatineSetup;
  /** Calorie + macro targets follow the maintenance (TDEE) estimate automatically. Off unless the user turns it on. Device-only. */
  autoTargets: boolean;
  /** Day the automatic targets were last applied ('YYYY-MM-DD'). */
  autoTargetsDay: string | null;
  weighReminder: WeighReminder;
  weighReminderAsk: ReminderAsk;
  /** Day the weigh-in reminder was last offered ('YYYY-MM-DD'). */
  weighReminderAskedOn: string | null;
  creatineReminder: DailyReminder;
  waterReminder: WaterReminder;
  clipboardAccess: ClipboardAccess;
  /** Show the fasting timer card on Diet (Profile → Preferences). Device-only. */
  fastingTimer: boolean;
  /** Show the caffeine & alcohol card on Diet (Profile → Preferences). Device-only. */
  drinksTracker: boolean;
  /** Today's calorie card: the day's expected burn or calories left. Device-only. */
  calorieView: 'burn' | 'left';
  /** Usual steps a day for the burn estimate; null = typical for the activity level. Device-only. */
  dailySteps: number | null;
  /** Use the real step count from Health Connect (Android). Device-only, like the permission. */
  healthSteps: boolean;
  /** Steps Health Connect missed on one day (typed total minus its count then); new steps still add up. Device-only. */
  stepsFix: { day: string; offset: number } | null;
  /** Last fasting goal picked (hours). Device-only. */
  fastingHours: number;
  /** Privacy Notice version last shown on this device (an updated notice is shown once). Device-only. */
  privacyNoticeSeen: string | null;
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
  onboardingDone: false,
  starterTemplatesFor: null as string | null,
  starterTemplatesVersion: null as string | null,
  isNewAccount: false,
  body: EMPTY_BODY,
  name: '',
  units: initialUnits(),
  theme: 'light' as ThemePref,
  targets: { calories: 2200, protein_g: 150, carbs_g: 230, fat_g: 70 },
  macroPlan: EMPTY_MACRO_PLAN,
  waterGoalMl: 2500,
  workoutsPerWeek: 3,
  splitCore: false,
  coreWorkoutsPerWeek: 2,
  onTargetPct: 10,
  waterPresetsMl: null as { small: number; large: number } | null,
  defaultRestSeconds: 120,
  creatine: EMPTY_CREATINE,
  autoTargets: false,
  autoTargetsDay: null as string | null,
  weighReminder: { enabled: false, hour: 7, minute: 30 } as WeighReminder,
  weighReminderAsk: 'ask' as ReminderAsk,
  weighReminderAskedOn: null as string | null,
  creatineReminder: { enabled: false, hour: 9, minute: 0 } as DailyReminder,
  waterReminder: { enabled: false, startHour: 9, endHour: 21, everyHours: 2 } as WaterReminder,
  clipboardAccess: 'ask' as ClipboardAccess,
  fastingTimer: false,
  drinksTracker: true,
  calorieView: 'burn' as 'burn' | 'left',
  dailySteps: null as number | null,
  healthSteps: false,
  stepsFix: null as { day: string; offset: number } | null,
  fastingHours: 16,
  privacyNoticeSeen: null as string | null,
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
    {
      name: 'kubat-settings',
      storage: zustandStorage,
      version: 5,
      // v2: light mode became the default — move existing installs to light once.
      // v3: Ink & Mint / Midnight Lime became the defaults — drop any preview palette once.
      // v4: Desert Clay / Ember Night; preview palettes and the System theme removed (System → Light).
      // v5: goals never change on their own unless the user asks: automatic targets off once (they used to default to on).
      migrate: (persisted, version) => {
        if (!persisted || typeof persisted !== 'object') return persisted as SettingsState;
        let s = persisted as Partial<SettingsState>;
        if (version < 2) s = { ...s, theme: 'light' };
        if (version < 4) {
          const { paletteId: _p, ...rest } = s as Partial<SettingsState> & { paletteId?: unknown };
          s = { ...rest, theme: s.theme === 'dark' ? 'dark' : 'light' };
        }
        if (version < 5) s = { ...s, autoTargets: false };
        return s as SettingsState;
      },
    },
  ),
);
