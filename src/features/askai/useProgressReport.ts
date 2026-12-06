import { useMemo } from 'react';

import { useMeasurements } from '@/features/body/api';
import { useDayFlags } from '@/features/diet/api/dayFlags';
import { useEntries, useEntryItems, useWater, useWeighIns } from '@/features/diet/api/queries';
import { dailyWeights } from '@/features/diet/logic/weight';
import { totalWorkoutGoal } from '@/features/goals/logic';
import { useGoals } from '@/features/goals/useGoals';
import { useSetsBetween, useWorkouts } from '@/features/workouts/api/queries';
import { trackingFor, useExerciseLibrary } from '@/features/workouts/exercises';
import { t, useLang } from '@/lib/i18n';
import { useSettings } from '@/lib/settings';
import type { Range, Scope } from './logic/range';
import { buildProgressReport, type Report } from './logic/report';

/** Loads the period's data and builds the "Ask AI" text (in the app language and units). */
export function useProgressReport(range: Range, scope: Scope): { report: Report; loading: boolean } {
  const lang = useLang();
  const units = useSettings((s) => s.units);
  const body = useSettings((s) => s.body);
  const goals = useGoals();
  const workouts = useWorkouts();
  const sets = useSetsBetween(range.start, range.end);
  const entries = useEntries(range.start, range.end);
  const items = useEntryItems(range.start, range.end);
  const water = useWater(range.start, range.end);
  const weigh = useWeighIns();
  const measures = useMeasurements();
  const { partial } = useDayFlags();
  const { byId } = useExerciseLibrary();

  const report = useMemo(
    () =>
      buildProgressReport({
        lang,
        range,
        scope,
        units,
        year: new Date().getFullYear(),
        profile: body,
        goals: {
          calories: goals.calories,
          protein_g: goals.protein_g,
          carbs_g: goals.carbs_g,
          fat_g: goals.fat_g,
          waterMl: goals.waterMl,
          workoutsPerWeek: totalWorkoutGoal(goals),
          onTargetPct: Math.round(goals.onTarget * 100),
        },
        workouts: workouts.data ?? [],
        sets: sets.data ?? [],
        exerciseName: (id) => byId.get(id)?.name ?? t('Exercise'),
        trackingOf: trackingFor,
        entries: entries.data ?? [],
        items: items.data ?? [],
        water: water.data ?? [],
        weights: dailyWeights(weigh.data ?? []),
        measurements: measures.data ?? [],
        partial,
      }),
    [lang, range, scope, units, body, goals, workouts.data, sets.data, byId, entries.data, items.data, water.data, weigh.data, measures.data, partial],
  );
  const loading = workouts.isLoading || sets.isLoading || entries.isLoading || items.isLoading || water.isLoading || weigh.isLoading || measures.isLoading;
  return { report, loading };
}
