import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Directions, Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { SlideInLeft, SlideInRight } from 'react-native-reanimated';

import { Button, Card, ListItem, Rows, Skeleton, SkeletonRows, TabScreen, Text } from '@/components';
import { useTabSwipeGesture } from '@/features/navigation/TabSwipe';
import { useEntries, useEntryItems, useWater, useWeighIns } from '@/features/diet/api/queries';
import { copyDay } from '@/features/diet/api/mutations';
import { DateNav } from '@/features/diet/components/DateNav';
import { DaySummary } from '@/features/diet/components/DaySummary';
import { EntryActionsSheet } from '@/features/diet/components/EntryActionsSheet';
import { MealSlotSection } from '@/features/diet/components/MealSlotSection';
import { WaterTodayCard } from '@/features/today/components/TodayCards';
import { CreatineCard } from '@/features/creatine/CreatineCard';
import { FastingCard } from '@/features/fasting/FastingCard';
import { DrinksCard } from '@/features/drinks/components/DrinksCard';
import { sumMacros } from '@/features/diet/logic/totals';
import { dailyWeights } from '@/features/diet/logic/weight';
import { useDietDay } from '@/features/diet/state/day';
import { useMealDraft } from '@/features/diet/state/draft';
import { slotForTime, type MealSlot } from '@/features/diet/types';
import type { MealEntryRow } from '@/lib/db-types';
import { addDays, formatDayLabel } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { useToday } from '@/lib/useToday';
import { toast } from '@/lib/toast';
import { formatWeight } from '@/lib/units';
import { motion, spacing } from '@/theme';
import { localeTag, t, tp } from '@/lib/i18n';

export default function DietToday() {
  const { day, dir, setDay } = useDietDay();
  const now = useToday();
  useEffect(() => useDietDay.getState().rollToToday(now), [now]);
  const settings = useSettings();
  const entriesQ = useEntries(day);
  const itemsQ = useEntryItems(day);
  const waterQ = useWater(day);
  const weighQ = useWeighIns();
  const prevEntries = useEntries(addDays(day, -1));
  const prevItems = useEntryItems(addDays(day, -1));
  const [actionsFor, setActionsFor] = useState<MealEntryRow | null>(null);

  const entries = useMemo(() => entriesQ.data ?? [], [entriesQ.data]);
  const items = useMemo(() => itemsQ.data ?? [], [itemsQ.data]);
  const total = useMemo(() => sumMacros(items), [items]);
  const latestWeight = useMemo(() => {
    const d = dailyWeights((weighQ.data ?? []).filter((w) => w.date <= day));
    return d[d.length - 1];
  }, [weighQ.data, day]);


  const add = (slot: MealSlot) => {
    useMealDraft.getState().reset(day, slot);
    router.push('/diet/add');
  };

  const refresh = () => {
    void entriesQ.refetch();
    void itemsQ.refetch();
    void waterQ.refetch();
    void weighQ.refetch();
  };

  const copyYesterday = () => {
    const n = copyDay(prevEntries.data ?? [], prevItems.data ?? [], day);
    toast.success(n ? tp(n, 'Copied {n} meal from {day}', 'Copied {n} meals from {day}', { day: formatDayLabel(addDays(day, -1)) }) : t('Nothing logged the day before'));
  };

  return (
    <>
      <TabScreen title={t('Diet')} onRefresh={refresh} refreshing={entriesQ.isRefetching}>
            <DayFling day={day} onChange={setDay}>
              <DateNav day={day} onChange={setDay} />
            </DayFling>
            {entriesQ.isLoading || itemsQ.isLoading ? (
              <DaySkeleton />
            ) : (
              <Animated.View key={day} entering={(dir > 0 ? SlideInRight : SlideInLeft).duration(motion.base)} style={{ gap: spacing.md }}>
                <DaySummary total={total} targets={settings.targets} />
                <Button title={t('Log meal')} icon="plus" large onPress={() => add(slotForTime())} />
                {entries.length === 0 ? (
                  <Text size="sm" color="textSecondary" align="center">
                    {day === now ? t('No meals logged today') : day === addDays(now, -1) ? t('No meals logged yesterday') : t('No meals logged on {day}', { day: formatDayLabel(day) })}
                  </Text>
                ) : null}
                <MealSlotSection
                  entries={entries}
                  items={items}
                  onAdd={() => add(slotForTime())}
                  onOpenEntry={(e) => router.push({ pathname: '/diet/review', params: { entryId: e.id, date: e.date } })}
                  onEntryActions={setActionsFor}
                />
                {entries.length === 0 && (prevEntries.data?.length ?? 0) > 0 ? (
                  <Button title={t('Same as {day}', { day: formatDayLabel(addDays(day, -1)).toLocaleLowerCase(localeTag()) })} icon="copy" variant="secondary" onPress={copyYesterday} />
                ) : null}
              </Animated.View>
            )}
            <FastingCard />
            <CreatineCard day={day} />
            <DrinksCard day={day} />
            <WaterTodayCard day={day} logs={waterQ.data ?? []} goalMl={settings.waterGoalMl} unit={settings.units.water} />
            <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
              <Rows inset>
                <ListItem
                  icon="weight"
                  title={t('Weight')}
                  value={latestWeight ? formatWeight(latestWeight.weight_kg, settings.units.weight) : undefined}
                  subtitle={latestWeight ? formatDayLabel(latestWeight.date) : t('No weigh-ins yet')}
                  onPress={() => router.push('/diet/weight')}
                />
                <ListItem icon="chart" title={t('Weekly summary')} onPress={() => router.push('/diet/weekly')} />
                <ListItem icon="bookmark" title={t('Saved meals')} onPress={() => router.push('/diet/saved-meals')} />
                <ListItem icon="apple" title={t('My ingredients')} onPress={() => router.push('/diet/foods')} />
              </Rows>
            </Card>
            <Text size="xs" color="textMuted" align="center">
              {t('Swipe the date to change the day, or the page to change tabs')}
            </Text>
      </TabScreen>
      <EntryActionsSheet entry={actionsFor} items={items} onClose={() => setActionsFor(null)} />
    </>
  );
}

/** Swiping the date bar changes the day (the rest of the page swipes between tabs). */
function DayFling({ day, onChange, children }: { day: string; onChange: (d: string) => void; children: React.ReactNode }) {
  const tabSwipe = useTabSwipeGesture();
  let left = Gesture.Fling().direction(Directions.LEFT).runOnJS(true).onEnd(() => onChange(addDays(day, 1)));
  let right = Gesture.Fling().direction(Directions.RIGHT).runOnJS(true).onEnd(() => onChange(addDays(day, -1)));
  if (tabSwipe) {
    left = left.blocksExternalGesture(tabSwipe);
    right = right.blocksExternalGesture(tabSwipe);
  }
  return <GestureDetector gesture={Gesture.Exclusive(left, right)}>{children}</GestureDetector>;
}

/** Matches the loaded layout: calorie card, then meal cards. */
function DaySkeleton() {
  return (
    <>
      <Card style={{ gap: spacing.md }}>
        <Skeleton line="xs" width="30%" />
        <Skeleton line="display" width="45%" />
        <Skeleton line="sm" width="50%" />
        <Skeleton height={spacing.xs + 2} />
        <Skeleton line="md" width="100%" />
      </Card>
      <SkeletonRows rows={2} />
      <SkeletonRows rows={1} />
    </>
  );
}
