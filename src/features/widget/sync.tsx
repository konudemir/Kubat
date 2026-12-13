/** Keeps the Android home-screen widget up to date (no-op on web / iOS). */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useMemo } from 'react';
import { Platform } from 'react-native';

import { useCreatineLogs } from '@/features/creatine/api';
import { useEntryItems, useWater } from '@/features/diet/api/queries';
import { sumMacros } from '@/features/diet/logic/totals';
import { useGoals } from '@/features/goals/useGoals';
import { useStreaks } from '@/features/streaks/useStreaks';
import { t } from '@/lib/i18n';
import { useSettings } from '@/lib/settings';
import { useToday } from '@/lib/useToday';
import { formatWater, waterToDisplay, trimNumber } from '@/lib/units';
import { useTheme } from '@/theme';
import { readSnapshot, snapshotKey, WIDGET_NAME, WIDGET_STORAGE_KEY, widgetView, type WidgetSnapshot } from './logic';

const ANDROID = Platform.OS === 'android';

async function redraw(snap: WidgetSnapshot | null) {
  if (!ANDROID) return;
  try {
    const { requestWidgetUpdate } = await import('react-native-android-widget');
    const { TodayWidget } = await import('./TodayWidget');
    const { toDay } = await import('@/lib/dates');
    await requestWidgetUpdate({
      widgetName: WIDGET_NAME,
      renderWidget: (info) => <TodayWidget snap={snap} view={snap ? widgetView(snap, toDay()) : null} width={info.width} />,
    });
  } catch {
    // no widget on the home screen, or an APK without the widget module
  }
}

/** Sign-out: forget the snapshot and show "Open Kubat". */
export async function clearWidget() {
  if (!ANDROID) return;
  await AsyncStorage.removeItem(WIDGET_STORAGE_KEY).catch(() => {});
  await redraw(null);
}

/** Tab layout: write today's numbers for the widget whenever they change. */
export function useWidgetSync() {
  const today = useToday();
  const items = useEntryItems(today);
  const water = useWater(today);
  const creatine = useCreatineLogs();
  const goals = useGoals();
  const streaks = useStreaks();
  const creatineSetup = useSettings((s) => s.creatine.setupDone);
  const waterUnit = useSettings((s) => s.units.water);
  const { dark } = useTheme();

  const snap = useMemo<WidgetSnapshot | null>(() => {
    if (!ANDROID || !items.data) return null;
    const total = sumMacros(items.data);
    const waterMl = (water.data ?? []).reduce((s, w) => s + Number(w.amount_ml), 0);
    const goalText = formatWater(goals.waterMl, waterUnit);
    const amount = (ml: number) => `${trimNumber(waterToDisplay(ml, waterUnit), waterUnit === 'ml' ? 0 : 1)} / ${goalText}`;
    const logs = creatine.data ?? [];
    return {
      date: today,
      kcal: Math.round(total.calories),
      kcalGoal: goals.calories,
      proteinG: total.protein_g,
      proteinGoalG: goals.protein_g,
      waterMl,
      waterGoalMl: goals.waterMl,
      waterText: amount(waterMl),
      waterEmptyText: amount(0),
      creatine: creatineSetup || logs.length ? logs.some((l) => l.date === today) : null,
      streak: streaks.find((s) => s.key === 'food')?.current ?? 0,
      dark,
      labels: {
        kcalLeft: t('kcal left'),
        kcalOver: t('kcal over'),
        protein: t('Protein {g} / {goal} g'),
        water: t('Water {amount}'),
        creatine: t('Creatine'),
        streak: t('{n}-day streak'),
        openApp: t('Open Kubat'),
      },
    };
  }, [items.data, water.data, creatine.data, goals, streaks, creatineSetup, waterUnit, dark, today]);

  useEffect(() => {
    if (!snap) return;
    let cancelled = false;
    void (async () => {
      const old = readSnapshot(await AsyncStorage.getItem(WIDGET_STORAGE_KEY).catch(() => null));
      if (cancelled || (old && snapshotKey(old) === snapshotKey(snap))) return;
      await AsyncStorage.setItem(WIDGET_STORAGE_KEY, snapshotKey(snap)).catch(() => {});
      await redraw(snap);
    })();
    return () => {
      cancelled = true;
    };
  }, [snap]);
}
