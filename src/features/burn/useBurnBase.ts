/**
 * Read-only inputs for the calculator: the profile values (sex, age, height
 * and latest weight) and the workouts logged on a day. Nothing is written.
 */
import { useMemo } from 'react';

import { useWeighIns } from '@/features/diet/api/queries';
import { dailyWeights } from '@/features/diet/logic/weight';
import { ageFromBirthYear } from '@/features/onboarding/logic/plan';
import { useWorkouts } from '@/features/workouts/api/queries';
import { toDay } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { TYPICAL_PROFILE, workoutIntensity, type BurnProfile, type Entry } from './logic/calc';

export type BaseProfile = { profile: BurnProfile; missing: (keyof BurnProfile)[] };

export function useBaseProfile(): BaseProfile {
  const body = useSettings((s) => s.body);
  const weigh = useWeighIns();
  return useMemo(() => {
    const daily = dailyWeights((weigh.data ?? []).map((w) => ({ ...w, weight_kg: Number(w.weight_kg) })));
    const latest = daily.length ? daily[daily.length - 1].weight_kg : null;
    const missing: (keyof BurnProfile)[] = [];
    if (!body.sex) missing.push('sex');
    if (!body.birthYear) missing.push('age');
    if (!body.heightCm) missing.push('heightCm');
    if (!latest) missing.push('weightKg');
    return {
      profile: {
        sex: body.sex ?? TYPICAL_PROFILE.sex,
        age: body.birthYear ? ageFromBirthYear(body.birthYear) : TYPICAL_PROFILE.age,
        heightCm: body.heightCm ?? TYPICAL_PROFILE.heightCm,
        weightKg: latest ?? TYPICAL_PROFILE.weightKg,
      },
      missing,
    };
  }, [body, weigh.data]);
}

/** Logged workouts on `day` (local day of the start) as calculator entries. */
export function useWorkoutEntries(day: string): Entry[] {
  const workouts = useWorkouts();
  return useMemo(
    () =>
      (workouts.data ?? [])
        .filter((w) => toDay(new Date(w.started_at)) === day && w.duration_seconds > 0)
        .map((w) => ({
          key: `w:${w.id}`,
          activityId: 'weights',
          minutes: Math.round(w.duration_seconds / 60),
          intensity: workoutIntensity(w.total_sets, w.duration_seconds),
          workoutId: w.id,
          workoutName: w.name,
        })),
    [workouts.data, day],
  );
}
