import { useMemo } from 'react';
import { View } from 'react-native';

import { BarChart, Card, EmptyState, Label, LineChart, ListItem, MetricTile, Num, SkeletonList, Text } from '@/components';
import { totalWorkoutGoal } from '@/features/goals/logic';
import { useGoals } from '@/features/goals/useGoals';
import { usePRSets, useWorkouts } from '@/features/workouts/api/queries';
import { useExerciseLibrary } from '@/features/workouts/exercises';
import { estimate1RM } from '@/features/workouts/logic/strength';
import { startWorkout } from '@/features/workouts/start';
import { formatShortDate, fromDay } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { useUnitOf } from '@/features/workouts/useExerciseUnit';
import { formatWeight, trimNumber, weightToDisplay } from '@/lib/units';
import { spacing } from '@/theme';
import { latestPRs, volumeByDay, weeklyWorkouts } from '../logic/aggregate';
import { WorkoutHeatmap } from './Heatmap';
import { MuscleMapCard } from '@/features/muscles/components/MuscleMapCard';
import { t } from '@/lib/i18n';
import { router } from '@/lib/nav';

const compact = (n: number) => (n >= 10000 ? `${trimNumber(n / 1000, 0)}k` : n >= 1000 ? `${trimNumber(n / 1000, 1)}k` : String(Math.round(n)));

/** Progress → Strength: workouts/week, volume trend, recent PRs, heatmap. */
export function StrengthSection({ start, end }: { start: string; end: string }) {
  const goals = useGoals();
  const weekGoal = totalWorkoutGoal(goals);
  const unit = useSettings((s) => s.units.weight);
  const unitOf = useUnitOf();
  const workouts = useWorkouts();
  const prs = usePRSets();
  const { byId } = useExerciseLibrary();
  const list = useMemo(() => workouts.data ?? [], [workouts.data]);
  const weeks = useMemo(() => weeklyWorkouts(list, start, end).slice(-26), [list, start, end]);
  const volume = useMemo(() => volumeByDay(list), [list]);
  const recent = useMemo(() => latestPRs(prs.data ?? []), [prs.data]);
  const total = weeks.reduce((s, w) => s + w.count, 0);
  const totalVol = weeks.reduce((s, w) => s + w.volume, 0);
  const avg = weeks.length ? total / weeks.length : 0;

  if (workouts.isLoading && list.length === 0) return <SkeletonList rows={3} />;
  if (list.length === 0) {
    return (
      <Card>
        <EmptyState icon="dumbbell" title={t('No workouts yet')} message={t('Finish your first workout to see strength progress here.')} action={t('Start workout')} onAction={() => void startWorkout()} />
      </Card>
    );
  }
  return (
    <View style={{ gap: spacing.lg }}>
      <Card style={{ gap: spacing.md }}>
        <View>
          <Label>{t('Workouts')}</Label>
          <Num value={String(total)} size="xl" />
        </View>
        <View style={{ flexDirection: 'row', gap: spacing.lg }}>
          <MetricTile label={t('Per week')} value={trimNumber(avg, 1)} />
          <MetricTile label={t('Volume')} value={compact(weightToDisplay(totalVol, unit))} unit={unit} />
        </View>
      </Card>
      <Card style={{ gap: spacing.md }}>
        <Text weight="semibold">{t('Workouts per week')}</Text>
        <BarChart height={140} color="workouts" target={weekGoal} bars={weeks.map((w) => ({ label: formatShortDate(fromDay(w.week)), value: w.count, highlight: w.count >= weekGoal }))} />
        <Text size="xs" color="textSecondary">
          {goals.splitCore ? t('Highlighted weeks reached your goal of {n} workouts, gym and core together (line).', { n: weekGoal }) : t('Highlighted weeks reached your goal of {n} workouts (line).', { n: weekGoal })}
        </Text>
      </Card>
      <Card style={{ gap: spacing.md }}>
        <Text weight="semibold">{t('Weekly volume')}</Text>
        <LineChart
          height={170}
          series={[{ points: weeks.map((w) => ({ x: fromDay(w.week).getTime(), y: weightToDisplay(w.volume, unit) })), color: 'workouts', fill: true }]}
          formatY={compact}
          formatX={(x) => formatShortDate(new Date(x))}
          formatTooltip={(p) => `${compact(p.y)} ${unit} · ${t('wk of {date}', { date: formatShortDate(new Date(p.x)) })}`}
          emptyText={t('Train for two weeks to see a trend')}
        />
      </Card>
      <MuscleMapCard start={start} end={end} />
      <Card style={{ gap: spacing.sm }}>
        <Text weight="semibold">{t('Recent PRs')}</Text>
        {recent.length === 0 ? (
          <Text size="sm" color="textSecondary">
            {t('Beat your best set on an exercise to set a PR.')}
          </Text>
        ) : (
          recent.map((s) => (
            <ListItem
              key={s.id}
              title={byId.get(s.exercise_id)?.name ?? t('Exercise')}
              subtitle={`${formatWeight(Number(s.weight_kg), unitOf(s.exercise_id))} × ${s.reps} · ${t('e1RM')} ${formatWeight(estimate1RM(Number(s.weight_kg), s.reps), unitOf(s.exercise_id), 0)}`}
              value={formatShortDate(s.performed_at)}
              onPress={() => router.push({ pathname: '/exercises/[id]', params: { id: s.exercise_id, tab: 'progress' } })}
            />
          ))
        )}
      </Card>
      <Card>
        <WorkoutHeatmap volume={volume} />
      </Card>
    </View>
  );
}
