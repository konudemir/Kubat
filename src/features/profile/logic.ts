import type { ProfileRow } from '@/lib/db-types';
import type { BodyProfile } from '@/lib/settings';

/** Onboarding answers from a profiles row (invalid values -> null). */
export function profileToBody(r: Pick<ProfileRow, 'sex' | 'birth_year' | 'height_cm' | 'goal' | 'goal_weight_kg' | 'goal_pace' | 'activity_level'>): BodyProfile {
  const pick = <T extends string>(v: string | null, ok: readonly T[]): T | null => (v && (ok as readonly string[]).includes(v) ? (v as T) : null);
  const num = (v: number | string | null) => (v === null || v === undefined || !Number.isFinite(Number(v)) ? null : Number(v));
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
