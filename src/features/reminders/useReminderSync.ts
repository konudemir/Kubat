import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { useCreatineLogs } from '@/features/creatine/api';
import { useWater, useWeighIns } from '@/features/diet/api/queries';
import { useGoals } from '@/features/goals/useGoals';
import { useSettings } from '@/lib/settings';
import { formatWater } from '@/lib/units';
import { useToday } from '@/lib/useToday';
import { planReminders } from './logic';
import { syncReminders } from './sync';

/** Mounted in the tab layout: re-plans reminders when settings or today's logs change and when the app comes back. */
export function useReminderSync() {
  const tv = useToday();
  const weigh = useSettings((s) => s.weighReminder);
  const creatine = useSettings((s) => s.creatineReminder);
  const water = useSettings((s) => s.waterReminder);
  const dose = useSettings((s) => s.creatine.doseG);
  const unit = useSettings((s) => s.units.water);
  const goals = useGoals();
  const weighIns = useWeighIns();
  const logs = useCreatineLogs();
  const waterLogs = useWater(tv);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => st === 'active' && setTick((n) => n + 1));
    return () => sub.remove();
  }, []);

  const weighedToday = (weighIns.data ?? []).some((w) => w.date === tv);
  const creatineTakenToday = (logs.data ?? []).some((l) => l.date === tv);
  const waterMlToday = (waterLogs.data ?? []).reduce((s, w) => s + Number(w.amount_ml), 0);
  const ready = !weighIns.isLoading && !logs.isLoading && !waterLogs.isLoading;

  useEffect(() => {
    if (!ready) return undefined;
    const timer = setTimeout(() => {
      void syncReminders(
        planReminders({
          now: new Date(),
          weigh,
          creatine,
          water,
          weighedToday,
          creatineTakenToday,
          creatineDoseG: dose,
          waterMlToday,
          waterGoalMl: goals.waterMl,
          formatWater: (ml) => formatWater(ml, unit),
        }),
      );
    }, 800);
    return () => clearTimeout(timer);
  }, [ready, weigh, creatine, water, weighedToday, creatineTakenToday, dose, waterMlToday, goals.waterMl, unit, tv, tick]);
}
