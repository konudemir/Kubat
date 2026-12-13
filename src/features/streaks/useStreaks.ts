/** Streaks for the signed-in user from cached data (last STREAK_WINDOW days of food and water). */
import { useMemo } from 'react';

import { useCreatineLogs } from '@/features/creatine/api';
import { useDrinkLogs } from '@/features/drinks/api';
import { useEntryItems, useWater } from '@/features/diet/api/queries';
import { useGoals } from '@/features/goals/useGoals';
import { totalWorkoutGoal } from '@/features/goals/logic';
import { useWorkouts } from '@/features/workouts/api/queries';
import { addDays, toDay } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { useToday } from '@/lib/useToday';
import { foodLoggedDays } from '@/features/today/logic/today';
import { alcoholFreeDays, dailyStreak, daysReaching, weeklyStreak, type Streak } from './logic';

export const STREAK_WINDOW = 120;

export function useStreaks(): Streak[] {
  const now = useToday();
  const from = addDays(now, -STREAK_WINDOW);
  const items = useEntryItems(from, now);
  const water = useWater(from, now);
  const creatine = useCreatineLogs();
  const workouts = useWorkouts();
  const drinks = useDrinkLogs();
  const goals = useGoals();
  const creatineSetup = useSettings((s) => s.creatine.setupDone);
  const drinksOn = useSettings((s) => s.drinksTracker);
  return useMemo(() => {
    const rows = items.data ?? [];
    const out: Streak[] = [dailyStreak('food', foodLoggedDays(rows), now)];
    if (goals.protein_g > 0) out.push(dailyStreak('protein', daysReaching(rows.map((r) => ({ date: r.date, value: Number(r.protein_g) })), goals.protein_g * 0.9), now));
    out.push(dailyStreak('water', daysReaching((water.data ?? []).map((w) => ({ date: w.date, value: Number(w.amount_ml) })), goals.waterMl), now));
    out.push(weeklyStreak((workouts.data ?? []).map((w) => toDay(new Date(w.started_at))), totalWorkoutGoal(goals), now));
    const cl = creatine.data ?? [];
    if (creatineSetup || cl.length) out.push(dailyStreak('creatine', new Set(cl.map((l) => l.date)), now));
    const dl = drinks.data ?? [];
    if (drinksOn && dl.length) {
      const start = dl.reduce((m, d) => (d.date < m ? d.date : m), dl[0].date);
      const alcohol = new Set(dl.filter((d) => Number(d.alcohol_g) > 0).map((d) => d.date));
      out.push(dailyStreak('alcoholFree', alcoholFreeDays(alcohol, start < from ? from : start, now), now));
    }
    return out;
  }, [items.data, water.data, creatine.data, workouts.data, drinks.data, goals, creatineSetup, drinksOn, now, from]);
}
