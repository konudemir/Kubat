import { useMemo } from 'react';

import { useCreatineLogs, creatineStart } from '@/features/creatine/api';
import { useDayFlags } from '@/features/diet/api/dayFlags';
import { useEntryItems, useWeighIns } from '@/features/diet/api/queries';
import { partialThreshold } from '@/features/diet/logic/dayFlags';
import { totalsByDay } from '@/features/diet/logic/totals';
import { dailyWeights } from '@/features/diet/logic/weight';
import { planFromBody } from '@/features/onboarding/logic/plan';
import { addDays } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { useToday } from '@/lib/useToday';
import { estimateTdee, maintenanceFrom, MAX_WINDOW_DAYS, type Maintenance } from './logic';

/**
 * Current maintenance estimate (recomputed from data every day): adaptive
 * TDEE once there are 14 valid days, else the setup formula ("Initial
 * estimate"). Also returns the partial-day threshold that goes with it.
 */
export function useMaintenance(): { maintenance: Maintenance | null; threshold: number; loading: boolean } {
  const tv = useToday();
  const items = useEntryItems(addDays(tv, -(MAX_WINDOW_DAYS + 1)), addDays(tv, -1));
  const weigh = useWeighIns();
  const { flags } = useDayFlags();
  const body = useSettings((s) => s.body);
  const since = useSettings((s) => s.creatine.since);
  const logs = useCreatineLogs();
  const loading = items.isLoading || weigh.isLoading;

  return useMemo(() => {
    const kcalByDay = new Map<string, number>();
    for (const [d, m] of totalsByDay(items.data ?? [])) kcalByDay.set(d, m.calories);
    const weights = dailyWeights((weigh.data ?? []).map((w) => ({ ...w, weight_kg: Number(w.weight_kg) })));
    const latest = weights.length ? weights[weights.length - 1].weight_kg : null;
    const initial = planFromBody(body, latest)?.tdee ?? null;
    const creatineSince = creatineStart(since, logs.data ?? []);
    const run = (threshold: number) => estimateTdee({ kcalByDay, weights, flags, today: tv, threshold, creatineSince });
    // The threshold depends on maintenance (50 % of it, max 1,000 kcal): estimate with the formula's, then settle.
    const first = partialThreshold(initial);
    let est = run(first);
    const threshold = partialThreshold(maintenanceFrom(est, initial)?.kcal);
    if (threshold !== first) est = run(threshold);
    return { maintenance: maintenanceFrom(est, initial), threshold, loading };
  }, [items.data, weigh.data, flags, body, since, logs.data, tv, loading]);
}
