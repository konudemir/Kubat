/**
 * Read-only inputs for the calculator: the profile values (sex, age, height
 * and latest weight) and the workouts logged on a day. Nothing is written.
 */
import { useMemo } from 'react';

import { useWeighIns } from '@/features/diet/api/queries';
import { dailyWeights } from '@/features/diet/logic/weight';
import { ageFromBirthYear } from '@/features/onboarding/logic/plan';
import { useSetsBetween, useWorkouts } from '@/features/workouts/api/queries';
import { useExerciseLibrary } from '@/features/workouts/exercises';
import { addDays, toDay } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { TYPICAL_PROFILE, workoutIntensity, type BurnProfile, type Entry } from './logic/calc';
import { massClass, type BurnSet } from './logic/strength';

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

/** Logged workouts on `day` (local day of the start) as calculator entries, with their completed sets. */
export function useWorkoutEntries(day: string): Entry[] {
  const workouts = useWorkouts();
  // a workout can start before midnight and end after it: read the days around too
  const sets = useSetsBetween(addDays(day, -1), addDays(day, 1));
  const { byId } = useExerciseLibrary();
  return useMemo(() => {
    const byWorkout = new Map<string, BurnSet[]>();
    for (const s of sets.data ?? []) {
      if (!s.done) continue;
      const list = byWorkout.get(s.workout_id) ?? [];
      list.push({ exerciseId: s.exercise_id, cls: massClass(byId.get(s.exercise_id)), setType: s.set_type, reps: s.reps, durationSeconds: s.duration_seconds, distanceM: s.distance_m });
      byWorkout.set(s.workout_id, list);
    }
    return (workouts.data ?? [])
      .filter((w) => toDay(new Date(w.started_at)) === day && w.duration_seconds > 0)
      .map((w) => ({
        key: `w:${w.id}`,
        activityId: 'weights',
        minutes: Math.round(w.duration_seconds / 60),
        intensity: workoutIntensity(w.total_sets, w.duration_seconds),
        workoutId: w.id,
        workoutName: w.name,
        sets: byWorkout.get(w.id),
      }));
  }, [workouts.data, sets.data, byId, day]);
}
