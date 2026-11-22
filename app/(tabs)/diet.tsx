import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { Directions, Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { SlideInLeft, SlideInRight } from 'react-native-reanimated';

import { Button, Card, ListItem, ParentGesturesContext, Rows, Skeleton, SkeletonRows, TabScreen, Text } from '@/components';
import { useEntries, useEntryItems, useWater, useWeighIns } from '@/features/diet/api/queries';
import { copyDay } from '@/features/diet/api/mutations';
import { DateNav } from '@/features/diet/components/DateNav';
import { DaySummary } from '@/features/diet/components/DaySummary';
import { EntryActionsSheet } from '@/features/diet/components/EntryActionsSheet';
import { MealSlotSection } from '@/features/diet/components/MealSlotSection';
import { WaterTodayCard } from '@/features/today/components/TodayCards';
import { CreatineCard } from '@/features/creatine/CreatineCard';
import { MicrosCard } from '@/features/diet/components/MicrosCard';
import { sumMacros } from '@/features/diet/logic/totals';
import { dailyWeights } from '@/features/diet/logic/weight';
import { useDietDay } from '@/features/diet/state/day';
import { useMealDraft } from '@/features/diet/state/draft';
import { MEAL_SLOTS, type MealSlot } from '@/features/diet/types';
import type { MealEntryRow } from '@/lib/db-types';
import { addDays, formatDayLabel } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { useToday } from '@/lib/useToday';
import { toast } from '@/lib/toast';
import { formatWeight } from '@/lib/units';
import { motion, spacing } from '@/theme';

export default function DietToday() {
  const { day, dir, setDay } = useDietDay();
  const t = useToday();
  useEffect(() => useDietDay.getState().rollToToday(t), [t]);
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

  const flingLeft = Gesture.Fling().direction(Directions.LEFT).runOnJS(true).onEnd(() => setDay(addDays(day, 1)));
  const flingRight = Gesture.Fling().direction(Directions.RIGHT).runOnJS(true).onEnd(() => setDay(addDays(day, -1)));
  const swipe = Gesture.Exclusive(flingLeft, flingRight);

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
    toast.success(n ? `Copied ${n} meal${n > 1 ? 's' : ''} from ${formatDayLabel(addDays(day, -1))}` : 'Nothing logged the day before');
  };

  return (
    <>
      <GestureDetector gesture={swipe}>
        <View style={{ flex: 1 }}>
          <ParentGesturesContext.Provider value={[flingLeft, flingRight]}>
          <TabScreen title="Diet" onRefresh={refresh} refreshing={entriesQ.isRefetching}>
            <DateNav day={day} onChange={setDay} />
            {entriesQ.isLoading || itemsQ.isLoading ? (
              <DaySkeleton />
            ) : (
              <Animated.View key={day} entering={(dir > 0 ? SlideInRight : SlideInLeft).duration(motion.base)} style={{ gap: spacing.md }}>
                <DaySummary total={total} targets={settings.targets} />
                {entries.length === 0 ? (
                  <Text size="sm" color="textSecondary" align="center">
                    {day === t ? 'No meals logged today' : formatDayLabel(day) === 'Yesterday' ? 'No meals logged yesterday' : `No meals logged on ${formatDayLabel(day)}`}
                  </Text>
                ) : null}
                {MEAL_SLOTS.map((slot) => (
                  <MealSlotSection
                    key={slot}
                    slot={slot}
                    entries={entries.filter((e) => e.slot === slot)}
                    items={items}
                    onAdd={() => add(slot)}
                    onOpenEntry={(e) => router.push({ pathname: '/diet/review', params: { entryId: e.id, date: e.date } })}
                    onEntryActions={setActionsFor}
                  />
                ))}
                {entries.length === 0 && (prevEntries.data?.length ?? 0) > 0 ? (
                  <Button title={`Same as ${formatDayLabel(addDays(day, -1)).toLowerCase()}`} icon="copy" variant="secondary" onPress={copyYesterday} />
                ) : null}
              </Animated.View>
            )}
            <MicrosCard items={items} />
            <CreatineCard day={day} />
            <WaterTodayCard day={day} logs={waterQ.data ?? []} goalMl={settings.waterGoalMl} unit={settings.units.water} />
            <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
              <Rows inset>
                <ListItem
                  icon="weight"
                  title="Weight"
                  value={latestWeight ? formatWeight(latestWeight.weight_kg, settings.units.weight) : undefined}
                  subtitle={latestWeight ? formatDayLabel(latestWeight.date) : 'No weigh-ins yet'}
                  onPress={() => router.push('/diet/weight')}
                />
                <ListItem icon="chart" title="Weekly summary" onPress={() => router.push('/diet/weekly')} />
                <ListItem icon="bookmark" title="Saved meals" onPress={() => router.push('/diet/saved-meals')} />
                <ListItem icon="apple" title="My foods" onPress={() => router.push('/diet/foods')} />
              </Rows>
            </Card>
            <Text size="xs" color="textMuted" align="center">
              Swipe left or right to change the day
            </Text>
          </TabScreen>
          </ParentGesturesContext.Provider>
        </View>
      </GestureDetector>
      <EntryActionsSheet entry={actionsFor} items={items} onClose={() => setActionsFor(null)} />
    </>
  );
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
