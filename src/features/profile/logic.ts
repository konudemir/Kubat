import type { ProfileRow } from '@/lib/db-types';
import type { BodyProfile, CreatineSetup } from '@/lib/settings';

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
