import { useMemo } from 'react';

import { useMeasurements } from '@/features/body/api';
import { useDayFlags } from '@/features/diet/api/dayFlags';
import { useEntryItems, useWeighIns } from '@/features/diet/api/queries';
import { totalsByDay } from '@/features/diet/logic/totals';
import { dailyWeights } from '@/features/diet/logic/weight';
import { useWorkouts } from '@/features/workouts/api/queries';
import { useGoals } from '@/features/goals/useGoals';
import type { ColorTokens } from '@/theme';
import { buildMarkers, monthSummary, type CalendarInput, type DayMarkers } from './logic/calendar';

/** Markers (+ month summary) for days in [start, end]. */
export function useCalendarData(start: string, end: string) {
  const goals = useGoals();
  const target = goals.calories;
  const tolerance = goals.onTarget;
  const items = useEntryItems(start, end);
  const workouts = useWorkouts();
  const weigh = useWeighIns();
  const meas = useMeasurements();
  const { partial } = useDayFlags();
  return useMemo(() => {
    const kcalByDay = new Map<string, number>();
    for (const [d, m] of totalsByDay(items.data ?? [])) kcalByDay.set(d, m.calories);
    const weights = dailyWeights(weigh.data ?? []);
    const input: CalendarInput = {
      workouts: workouts.data ?? [],
      kcalByDay,
      weighInDays: weights.map((w) => w.date),
      measurementDays: (meas.data ?? []).map((m) => m.date),
      calorieTarget: target,
      tolerance,
      partialDays: partial,
    };
    const markers = buildMarkers(input);
    return { markers, summary: monthSummary({ ...input, weights }, start, end), loading: items.isLoading || workouts.isLoading };
  }, [items.data, items.isLoading, workouts.data, workouts.isLoading, weigh.data, meas.data, target, tolerance, start, end, partial]);
}

/** Dot colors for a day's markers (workout · diet · body). */
export function markerDots(m: DayMarkers | undefined): (keyof ColorTokens)[] {
  if (!m) return [];
  const out: (keyof ColorTokens)[] = [];
  if (m.workout) out.push('workouts');
  if (m.diet) out.push(m.diet === 'on' ? 'success' : m.diet === 'partial' ? 'textMuted' : 'warning');
  if (m.body) out.push('textSecondary');
  return out;
}

export type { DayMarkers };
