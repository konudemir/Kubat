import { router, Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Button, Card, EmptyState, Icon, IconButton, MonthGrid, Screen, Text } from '@/components';
import { localDayOf, monthBounds, shiftMonth, workoutsOnDay } from '@/features/calendar/logic/calendar';
import { useWorkouts } from '@/features/workouts/api/queries';
import { formatDayLabel, formatDurationShort, monthNameLong, today } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { formatWeight } from '@/lib/units';
import { icon, spacing } from '@/theme';
import { t, tp } from '@/lib/i18n';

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

  const days = useMemo(() => new Set((q.data ?? []).map((w) => localDayOf(w.started_at))), [q.data]);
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
                {inMonth} workout{inMonth === 1 ? '' : 's'}
              </Text>
            </View>
            <IconButton icon="chevron-right" onPress={() => shift(1)} label={t('Next month')} />
          </View>
          <MonthGrid year={ym.y} month={ym.m} selected={selected} onShift={shift} cellHeight={52} dots={(d) => (days.has(d) ? ['workouts'] : [])} onSelect={setSelected} />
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
                  {new Date(w.started_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · {formatDurationShort(w.duration_seconds)} · {w.total_sets} sets · {formatWeight(Number(w.total_volume_kg), unit, 0)}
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
