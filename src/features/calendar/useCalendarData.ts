import { useMemo } from 'react';

import type { RingSpec } from '@/components';
import { useMeasurements } from '@/features/body/api';
import { useDayFlags } from '@/features/diet/api/dayFlags';
import { useEntryItems, useWeighIns } from '@/features/diet/api/queries';
import { totalsByDay } from '@/features/diet/logic/totals';
import { dailyWeights } from '@/features/diet/logic/weight';
import { useWorkouts } from '@/features/workouts/api/queries';
import { useGoals } from '@/features/goals/useGoals';
import { toDay } from '@/lib/dates';
import { useSession } from '@/lib/session';
import { useToday } from '@/lib/useToday';
import type { ColorTokens } from '@/theme';
import { buildMarkers, monthSummary, type CalendarInput, type DayMarkers } from './logic/calendar';
import { arcOpacity, buildRings, ringSummary, showsRing, type Arc, type DayRing } from './logic/ring';

/** Markers, goal rings (+ month summary) for days in [start, end]. */
export function useCalendarData(start: string, end: string) {
  const goals = useGoals();
  const target = goals.calories;
  const protein = goals.protein_g;
  const tolerance = goals.onTarget;
  const items = useEntryItems(start, end);
  const workouts = useWorkouts();
  const weigh = useWeighIns();
  const meas = useMeasurements();
  const { partial } = useDayFlags();
  const createdAt = useSession((s) => s.session?.user.created_at);
  const today = useToday();
  return useMemo(() => {
    const totals = totalsByDay(items.data ?? []);
    const kcalByDay = new Map<string, number>();
    for (const [d, m] of totals) kcalByDay.set(d, m.calories);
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
    const rings = buildRings({
      workouts: input.workouts,
      byDay: totals,
      bodyDays: [...input.weighInDays, ...input.measurementDays],
      calorieGoal: target,
      proteinGoal: protein,
      partialDays: partial,
    });
    const signupDay = createdAt ? toDay(new Date(createdAt)) : null;
    const ring = (day: string): RingSpec | null => ringSpec(rings.get(day), showsRing(day, today, signupDay, rings.has(day)));
    const bodyDot = (day: string): (keyof ColorTokens)[] => (rings.get(day)?.body ? ['textMuted'] : []);
    return {
      markers,
      rings,
      ring,
      bodyDot,
      ringSummary: ringSummary(rings, start, end),
      summary: monthSummary({ ...input, weights }, start, end),
      loading: items.isLoading || workouts.isLoading,
    };
  }, [items.data, items.isLoading, workouts.data, workouts.isLoading, weigh.data, meas.data, target, protein, tolerance, start, end, partial, createdAt, today]);
}

const dietArc = (a: Arc, color: keyof ColorTokens) => (a ? { color, hit: a.hit, opacity: arcOpacity(a) } : null);

/** Ring drawing spec for a day: top = workout, bottom-left = calories, bottom-right = protein. */
export function ringSpec(r: DayRing | undefined, show: boolean): RingSpec | null {
  if (!show) return null;
  return {
    top: r?.workout ? { color: 'workouts', hit: true, opacity: 1 } : null,
    left: dietArc(r?.calories ?? null, 'calories'),
    right: dietArc(r?.protein ?? null, 'protein'),
  };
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
