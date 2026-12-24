import { Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Card, IconButton, Label, ListItem, MetricTile, Screen, Segmented, SkeletonList, Text } from '@/components';
import { useDayFlags } from '@/features/diet/api/dayFlags';
import { useEntryItems, useWater, useWeighIns } from '@/features/diet/api/queries';
import { dailyWeights } from '@/features/diet/logic/weight';
import { useGoals } from '@/features/goals/useGoals';
import { buildRecap, periodRange, shiftPeriod, type Period } from '@/features/recap/logic';
import { useSetsBetween, useWorkouts } from '@/features/workouts/api/queries';
import { useExerciseLibrary } from '@/features/workouts/exercises';
import { formatDurationShort, monthNameLong } from '@/lib/dates';
import { t, tp } from '@/lib/i18n';
import { useSettings } from '@/lib/settings';
import { useToday } from '@/lib/useToday';
import { formatWater, groupNumber, trimNumber, weightToDisplay } from '@/lib/units';
import { spacing } from '@/theme';
import { router } from '@/lib/nav';

/** Month / year in review: training, nutrition and weight for one calendar month or year. */
export default function RecapScreen() {
  const tv = useToday();
  const [period, setPeriod] = useState<Period>(() => ({ kind: 'month', year: Number(tv.slice(0, 4)), month: Number(tv.slice(5, 7)) - 1 }));
  const { start, end } = periodRange(period);
  const units = useSettings((s) => s.units);
  const goals = useGoals();
  const workouts = useWorkouts();
  const sets = useSetsBetween(start, end);
  const items = useEntryItems(start, end);
  const water = useWater(start, end);
  const weigh = useWeighIns();
  const { partial } = useDayFlags();
  const { byId } = useExerciseLibrary();
  const isCurrent = start <= tv && tv <= end;

  const r = useMemo(
    () =>
      buildRecap({
        start,
        end,
        workouts: workouts.data ?? [],
        sets: sets.data ?? [],
        items: items.data ?? [],
        water: water.data ?? [],
        weights: dailyWeights(weigh.data ?? []),
        calorieGoal: goals.calories,
        tolerance: goals.onTarget,
        partial,
      }),
    [start, end, workouts.data, sets.data, items.data, water.data, weigh.data, goals.calories, goals.onTarget, partial],
  );
  const title = period.kind === 'year' ? String(period.year) : `${monthNameLong(period.month)} ${period.year}`;
  const w = (kg: number) => trimNumber(weightToDisplay(kg, units.weight), 1);
  const loading = workouts.isLoading || sets.isLoading || items.isLoading;

  return (
    <>
      <Stack.Screen
        options={{
          title: t('Recap'),
          headerRight: () => (
            <IconButton
              icon="share-2"
              label={t('Share progress')}
              onPress={() => router.push({ pathname: '/share', params: { kind: period.kind === 'year' ? 'year' : 'month', end: end < tv ? end : tv } })}
            />
          ),
        }}
      />
      <Screen>
        <Segmented<Period['kind']>
          value={period.kind}
          onChange={(kind) => setPeriod({ ...period, kind })}
          options={[
            { value: 'month', label: t('Month') },
            { value: 'year', label: t('Year') },
          ]}
        />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <IconButton icon="chevron-left" onPress={() => setPeriod(shiftPeriod(period, -1))} label={t('Previous')} />
          <Text weight="bold" size="lg">
            {title}
          </Text>
          <IconButton icon="chevron-right" onPress={() => setPeriod(shiftPeriod(period, 1))} disabled={isCurrent} label={t('Next')} />
        </View>
        {loading ? (
          <SkeletonList rows={3} />
        ) : (
          <>
            <Card tone="workouts" style={{ gap: spacing.md }}>
              <Label>{t('Training')}</Label>
              <View style={{ flexDirection: 'row', gap: spacing.lg }}>
                <MetricTile label={t('Workouts')} value={String(r.workouts)} />
                <MetricTile label={t('Time')} value={r.trainingSec ? formatDurationShort(r.trainingSec) : '—'} />
              </View>
              <View style={{ flexDirection: 'row', gap: spacing.lg }}>
                <MetricTile label={t('Volume')} value={groupNumber(Math.round(weightToDisplay(r.volumeKg, units.weight)))} unit={units.weight} />
                <MetricTile label={t('PRs')} value={String(r.prs)} />
              </View>
              {r.topExercise ? (
                <ListItem
                  icon="dumbbell"
                  title={byId.get(r.topExercise.id)?.name ?? t('Exercise')}
                  subtitle={tp(r.topExercise.sets, 'Most trained: {n} set', 'Most trained: {n} sets')}
                  onPress={() => router.push({ pathname: '/exercises/[id]', params: { id: r.topExercise?.id ?? '', tab: 'progress' } })}
                />
              ) : null}
            </Card>
            <Card tone="calories" style={{ gap: spacing.md }}>
              <Label>{t('Nutrition')}</Label>
              <View style={{ flexDirection: 'row', gap: spacing.lg }}>
                <MetricTile label={t('Days logged')} value={String(r.loggedDays)} />
                <MetricTile label={t('On target')} value={r.loggedDays ? `${r.daysOnTarget}/${r.loggedDays}` : '—'} />
              </View>
              <View style={{ flexDirection: 'row', gap: spacing.lg }}>
                <MetricTile label={t('Avg kcal')} value={r.loggedDays ? groupNumber(r.avgKcal) : '—'} />
                <MetricTile label={t('Avg protein')} value={r.loggedDays ? String(r.avgProtein) : '—'} unit={r.loggedDays ? 'g' : undefined} />
              </View>
              <Text size="sm" color="textSecondary">
                {r.avgWaterMl ? t('Water: {amount} a day on average', { amount: formatWater(r.avgWaterMl, units.water) }) : t('No water logged')}
              </Text>
            </Card>
            <Card style={{ gap: spacing.md }}>
              <Label>{t('Weight (trend)')}</Label>
              <View style={{ flexDirection: 'row', gap: spacing.lg }}>
                <MetricTile label={t('End')} value={r.weightEnd === null ? '—' : w(r.weightEnd)} unit={r.weightEnd === null ? undefined : units.weight} />
                <MetricTile
                  label={t('Change')}
                  value={r.weightChange === null ? '—' : `${r.weightChange > 0 ? '+' : ''}${w(r.weightChange)}`}
                  unit={r.weightChange === null ? undefined : units.weight}
                />
              </View>
            </Card>
          </>
        )}
      </Screen>
    </>
  );
}
