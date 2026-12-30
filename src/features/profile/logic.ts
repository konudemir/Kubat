import { readMacroPlan } from '@/features/goals/macroPlan';
import type { ProfileRow } from '@/lib/db-types';
import type { BodyProfile, CreatineSetup, SettingsState } from '@/lib/settings';

const pick = <T extends string>(v: string | null | undefined, ok: readonly T[]): T | null => (v && (ok as readonly string[]).includes(v) ? (v as T) : null);
const num = (v: number | string | null | undefined) => (v === null || v === undefined || !Number.isFinite(Number(v)) ? null : Number(v));

/** Onboarding answers from a profiles row (invalid values -> null). */
export function profileToBody(r: Pick<ProfileRow, 'sex' | 'birth_year' | 'height_cm' | 'goal' | 'goal_weight_kg' | 'goal_pace' | 'activity_level'>): BodyProfile {
  return {
    sex: pick(r.sex, ['male', 'female'] as const),
    birthYear: num(r.birth_year),
    heightCm: num(r.height_cm),
    goal: pick(r.goal, ['lose', 'maintain', 'gain'] as const),
    goalWeightKg: num(r.goal_weight_kg),
    pace: pick(r.goal_pace, ['slow', 'steady', 'fast'] as const),
    activity: pick(r.activity_level, ['sedentary', 'light', 'moderate', 'active'] as const),
  };
}

/** Creatine setup from a profiles row (missing columns on an old row -> not set up). */
export function profileToCreatine(r: Partial<Pick<ProfileRow, 'creatine_setup_done' | 'creatine_used_before' | 'creatine_frequency' | 'creatine_dose_g' | 'creatine_since'>>): CreatineSetup {
  return {
    setupDone: !!r.creatine_setup_done,
    usedBefore: typeof r.creatine_used_before === 'boolean' ? r.creatine_used_before : null,
    frequency: pick(r.creatine_frequency, ['daily', 'most_days', 'sometimes'] as const),
    doseG: num(r.creatine_dose_g),
    since: r.creatine_since && /^\d{4}-\d{2}-\d{2}/.test(r.creatine_since) ? r.creatine_since.slice(0, 10) : null,
  };
}

/** Local settings patch from a server `profiles` row (synced fields only). */
export function profileToSettingsPatch(data: ProfileRow, current: SettingsState): Partial<SettingsState> {
  return {
    name: data.display_name || current.name,
    // Finishing setup is one-way: a server row that hasn't caught up yet never sends you back to setup.
    onboardingDone: !!data.onboarding_completed || current.onboardingDone,
    isNewAccount: false,
    body: profileToBody(data),
    units: { weight: data.weight_unit as 'kg' | 'lb', distance: data.distance_unit as 'km' | 'mi', water: data.water_unit as 'ml' | 'floz' },
    theme: data.theme === 'dark' ? 'dark' : 'light',
    targets: { calories: data.calorie_target, protein_g: data.protein_target_g, carbs_g: data.carbs_target_g, fat_g: data.fat_target_g },
    macroPlan: data.macro_plan === undefined ? current.macroPlan : readMacroPlan(data.macro_plan),
    waterGoalMl: data.water_goal_ml,
    workoutsPerWeek: data.workouts_per_week ?? 3,
    splitCore: data.split_core ?? false,
    coreWorkoutsPerWeek: data.core_workouts_per_week ?? 2,
    onTargetPct: data.on_target_pct ?? 10,
    waterPresetsMl: data.water_small_ml && data.water_large_ml ? { small: data.water_small_ml, large: data.water_large_ml } : null,
    defaultRestSeconds: data.default_rest_seconds,
    creatine: profileToCreatine(data),
  };
}
