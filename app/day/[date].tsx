import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Label, Screen, SkeletonList } from '@/components';
import { DayBody, DayWorkouts } from '@/features/calendar/components/DaySections';
import { useEntries, useEntryItems, useWater } from '@/features/diet/api/queries';
import { DateNav } from '@/features/diet/components/DateNav';
import { DaySummary } from '@/features/diet/components/DaySummary';
import { EntryActionsSheet } from '@/features/diet/components/EntryActionsSheet';
import { MealSlotSection } from '@/features/diet/components/MealSlotSection';
import { sumMacros } from '@/features/diet/logic/totals';
import { useDietDay } from '@/features/diet/state/day';
import { useMealDraft } from '@/features/diet/state/draft';
import { MEAL_SLOTS, type MealSlot } from '@/features/diet/types';
import { WaterTodayCard } from '@/features/today/components/TodayCards';
import type { MealEntryRow } from '@/lib/db-types';
import { today } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { spacing } from '@/theme';
import { t } from '@/lib/i18n';

const isDay = (s?: string) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);

/** Everything for one day: workouts, meals by slot vs targets, water, weigh-in, measurements — and log to it. */
export default function DayDetail() {
  const params = useLocalSearchParams<{ date: string }>();
  const date = isDay(params.date) ? params.date : today();
  const settings = useSettings();
  const entries = useEntries(date);
  const items = useEntryItems(date);
  const water = useWater(date);
  const [actionsFor, setActionsFor] = useState<MealEntryRow | null>(null);
  const total = useMemo(() => sumMacros(items.data ?? []), [items.data]);

  const add = (slot: MealSlot) => {
    useDietDay.getState().setDay(date);
    useMealDraft.getState().reset(date, slot);
    router.push('/diet/add');
  };

  return (
    <>
      <Stack.Screen options={{ title: t('Day') }} />
      <Screen onRefresh={() => (void entries.refetch(), void items.refetch(), void water.refetch())} refreshing={entries.isRefetching}>
        <DateNav day={date} onChange={(d) => router.setParams({ date: d })} />
        <DayWorkouts date={date} />
        <View style={{ gap: spacing.sm }}>
          <Label>{t('Food')}</Label>
          {entries.isLoading || items.isLoading ? (
            <SkeletonList rows={2} />
          ) : (
            <>
              <DaySummary total={total} targets={settings.targets} />
              {MEAL_SLOTS.map((slot) => (
                <MealSlotSection
                  key={slot}
                  slot={slot}
                  entries={(entries.data ?? []).filter((e) => e.slot === slot)}
                  items={items.data ?? []}
                  onAdd={() => add(slot)}
                  onOpenEntry={(e) => router.push({ pathname: '/diet/review', params: { entryId: e.id, date: e.date } })}
                  onEntryActions={setActionsFor}
                />
              ))}
            </>
          )}
        </View>
        <WaterTodayCard day={date} logs={water.data ?? []} goalMl={settings.waterGoalMl} unit={settings.units.water} />
        <DayBody date={date} />
      </Screen>
      <EntryActionsSheet entry={actionsFor} items={items.data ?? []} onClose={() => setActionsFor(null)} />
    </>
  );
}
