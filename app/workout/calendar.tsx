import { Stack } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, EmptyState, Icon, IconButton, MonthGrid, Screen, Text } from '@/components';
import { localDayOf, monthBounds, shiftMonth, workoutsOnDay } from '@/features/calendar/logic/calendar';
import { RingLegend } from '@/features/calendar/components/RingLegend';
import { useCalendarData } from '@/features/calendar/useCalendarData';
import { useWorkouts } from '@/features/workouts/api/queries';
import { formatDayLabel, formatDurationShort, formatTime, monthNameLong, today } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { formatWeight } from '@/lib/units';
import { icon, spacing } from '@/theme';
import { t, tp } from '@/lib/i18n';
import { router } from '@/lib/nav';

/** Workouts → Calendar: a month of workout days; tap a day for its sessions. */
export default function WorkoutCalendar() {
  const unit = useSettings((s) => s.units.weight);
  const q = useWorkouts();
  const now = new Date();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [selected, setSelected] = useState(today());
  const shift = (n: number) => setYm(shiftMonth(ym.y, ym.m, n));
  const [start, end] = monthBounds(ym.y, ym.m);
  const isCurrent = ym.y === now.getFullYear() && ym.m === now.getMonth();
  // Same goal rings as every other calendar (workout / calories / protein thirds + body dot).
  const { ring, bodyDot } = useCalendarData(start, end);
  const inMonth = (q.data ?? []).filter((w) => {
    const d = localDayOf(w.started_at);
    return d >= start && d <= end;
  }).length;
  const list = workoutsOnDay(q.data ?? [], selected);

  return (
    <>
      <Stack.Screen
        options={{
          title: t('Workout calendar'),
          headerRight: () =>
            isCurrent ? null : (
              <Button
                title={t('Today')}
                small
                variant="secondary"
                onPress={() => {
                  setYm({ y: now.getFullYear(), m: now.getMonth() });
                  setSelected(today());
                }}
              />
            ),
        }}
      />
      <Screen onRefresh={() => q.refetch()} refreshing={q.isRefetching}>
        <Card style={{ gap: spacing.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <IconButton icon="chevron-left" onPress={() => shift(-1)} label={t('Previous month')} />
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text size="lg" weight="bold">
                {monthNameLong(ym.m)} {ym.y}
              </Text>
              <Text size="xs" color="textSecondary">
                {tp(inMonth, '{n} workout', '{n} workouts')}
              </Text>
            </View>
            <IconButton icon="chevron-right" onPress={() => shift(1)} label={t('Next month')} />
          </View>
          <RingLegend />
          <MonthGrid year={ym.y} month={ym.m} selected={selected} onShift={shift} cellHeight={52} ring={ring} dots={bodyDot} onSelect={setSelected} />
          <Text size="xs" color="textMuted" align="center">
            {t('Tap a day to see its workouts · swipe to change month')}
          </Text>
        </Card>

        <Text weight="semibold">{formatDayLabel(selected)}</Text>
        {list.length === 0 ? (
          <Card>
            <EmptyState compact icon="dumbbell" title={t('No workout this day')} />
          </Card>
        ) : (
          list.map((w) => (
            <Card key={w.id} onPress={() => router.push({ pathname: '/workout/[id]', params: { id: w.id } })} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text weight="semibold">{w.name}</Text>
                <Text size="sm" color="textSecondary">
                  {formatTime(w.started_at)} · {formatDurationShort(w.duration_seconds)} · {tp(w.total_sets, '{n} set', '{n} sets')} · {formatWeight(Number(w.total_volume_kg), unit, 0)}
                  {w.pr_count ? ` · ${tp(w.pr_count, '{n} PR', '{n} PRs')}` : ''}
                </Text>
              </View>
              <Icon name="chevron-right" size={icon.sm} tone="textMuted" />
            </Card>
          ))
        )}
      </Screen>
    </>
  );
}
