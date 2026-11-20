import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { Directions, Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { SlideInLeft, SlideInRight } from 'react-native-reanimated';

import { Button, Card, ListItem, ParentGesturesContext, Row, SkeletonList, TabScreen, Text } from '@/components';
import { useEntries, useEntryItems, useWater, useWeighIns } from '@/features/diet/api/queries';
import { copyDay } from '@/features/diet/api/mutations';
import { DateNav } from '@/features/diet/components/DateNav';
import { DaySummary } from '@/features/diet/components/DaySummary';
import { EntryActionsSheet } from '@/features/diet/components/EntryActionsSheet';
import { MealSlotSection } from '@/features/diet/components/MealSlotSection';
import { WaterTodayCard } from '@/features/today/components/TodayCards';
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
import { spacing } from '@/theme';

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
              <SkeletonList rows={3} />
            ) : (
              <Animated.View key={day} entering={(dir > 0 ? SlideInRight : SlideInLeft).springify().damping(20).mass(0.7)} style={{ gap: spacing.lg }}>
                <DaySummary total={total} targets={settings.targets} />
                {MEAL_SLOTS.map((slot, i) => (
                  <MealSlotSection
                    enterIndex={i + 1}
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
                  <Button title={`Same as ${formatDayLabel(addDays(day, -1)).toLowerCase()}`} icon="copy-outline" variant="secondary" onPress={copyYesterday} />
                ) : null}
              </Animated.View>
            )}
            <WaterTodayCard day={day} logs={waterQ.data ?? []} goalMl={settings.waterGoalMl} unit={settings.units.water} />
            <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
              <ListItem
                tint="fat"
                icon="scale-outline"
                title="Weight"
                subtitle={latestWeight ? `${formatWeight(latestWeight.weight_kg, settings.units.weight)} · ${formatDayLabel(latestWeight.date)}` : 'Log your first weigh-in'}
                onPress={() => router.push('/diet/weight')}
              />
              <ListItem icon="stats-chart-outline" tint="success" title="Weekly summary" onPress={() => router.push('/diet/weekly')} />
              <ListItem icon="bookmark-outline" tint="warning" title="Saved meals" onPress={() => router.push('/diet/saved-meals')} />
              <ListItem icon="nutrition-outline" tint="protein" title="My foods" onPress={() => router.push('/diet/foods')} />
            </Card>
            <Row style={{ justifyContent: 'center' }}>
              <Text size="xs" color="textMuted">
                Swipe left/right to change day
              </Text>
            </Row>
          </TabScreen>
          </ParentGesturesContext.Provider>
        </View>
      </GestureDetector>
      <EntryActionsSheet entry={actionsFor} items={items} onClose={() => setActionsFor(null)} />
    </>
  );
}
