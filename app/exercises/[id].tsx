import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Button, Card, EmptyState, Label, LineChart, Row, Screen, Segmented, Text } from '@/components';
import { deleteCustomExercise } from '@/features/workouts/api/mutations';
import { useExerciseSets } from '@/features/workouts/api/queries';
import { ExerciseAnimation } from '@/features/workouts/components/ExerciseAnimation';
import { titleCase, useExerciseLibrary } from '@/features/workouts/exercises';
import { bestSet, e1rmTimeline, estimate1RM } from '@/features/workouts/logic/strength';
import { confirm } from '@/lib/confirm';
import { formatShortDate } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { trimNumber, weightToDisplay } from '@/lib/units';
import { spacing } from '@/theme';

type Tab = 'about' | 'history' | 'progress';

export default function ExerciseDetail() {
  const { id, tab: initialTab } = useLocalSearchParams<{ id: string; tab?: Tab }>();
  const unit = useSettings((s) => s.units.weight);
  const { byId } = useExerciseLibrary();
  const ex = byId.get(id);
  const sets = useExerciseSets(id);
  const [tab, setTab] = useState<Tab>(initialTab === 'history' || initialTab === 'progress' ? initialTab : 'about');
  const history = useMemo(() => (sets.data ?? []).map((s) => ({ ...s, weight_kg: Number(s.weight_kg) })), [sets.data]);
  const timeline = useMemo(() => e1rmTimeline(history), [history]);
  const best = bestSet(history);
  const heaviest = history.reduce((m, s) => Math.max(m, s.weight_kg), 0);
  const prs = useMemo(() => history.filter((s) => s.is_pr).slice(0, 10), [history]);
  const w = (kg: number) => trimNumber(weightToDisplay(kg, unit), 1);

  const byWorkout = useMemo(() => {
    const m = new Map<string, typeof history>();
    for (const s of history) m.set(s.workout_id, [...(m.get(s.workout_id) ?? []), s]);
    return [...m.values()].sort((a, b) => b[0].performed_at.localeCompare(a[0].performed_at));
  }, [history]);

  const name = ex?.name ?? 'Exercise';
  return (
    <>
      <Stack.Screen options={{ title: name }} />
      <Screen onRefresh={() => sets.refetch()} refreshing={sets.isRefetching}>
        <Segmented<Tab>
          value={tab}
          onChange={setTab}
          options={[
            { value: 'about', label: 'About' },
            { value: 'history', label: 'History' },
            { value: 'progress', label: 'Progress' },
          ]}
        />
        {tab === 'about' ? (
          <>
            <View style={{ alignItems: 'center' }}>
              <ExerciseAnimation exerciseId={id} size={300} />
            </View>
            {ex ? (
              <Card style={{ gap: spacing.sm }}>
                <Row style={{ flexWrap: 'wrap' }}>
                  <Label>Primary</Label>
                  <Text>{titleCase(ex.primaryMuscles.join(', ') || '—')}</Text>
                </Row>
                {ex.secondaryMuscles.length ? (
                  <Row style={{ flexWrap: 'wrap' }}>
                    <Label>Secondary</Label>
                    <Text color="textSecondary">{titleCase(ex.secondaryMuscles.join(', '))}</Text>
                  </Row>
                ) : null}
                <Row>
                  <Label>Equipment</Label>
                  <Text>{titleCase(ex.equipment)}</Text>
                </Row>
              </Card>
            ) : null}
            {ex?.instructions.length ? (
              <Card style={{ gap: spacing.sm }}>
                <Label>How to</Label>
                {ex.instructions.map((s, i) => (
                  <Text key={i} color="textSecondary">
                    {i + 1}. {s}
                  </Text>
                ))}
              </Card>
            ) : null}
            {ex?.custom ? (
              <Button
                title="Delete custom exercise"
                variant="danger"
                onPress={async () => {
                  if (await confirm('Delete exercise?', 'Past workouts keep their sets.')) {
                    deleteCustomExercise(id);
                    router.back();
                  }
                }}
              />
            ) : null}
          </>
        ) : null}
        {tab === 'history' ? (
          byWorkout.length === 0 ? (
            <EmptyState icon="clock" title="No history yet" message="Complete a set of this exercise to see it here." />
          ) : (
            byWorkout.map((list) => (
              <Card key={list[0].workout_id} onPress={() => router.push({ pathname: '/workout/[id]', params: { id: list[0].workout_id } })} style={{ gap: 2 }}>
                <Text weight="semibold">{formatShortDate(list[0].performed_at)}</Text>
                {[...list].sort((a, b) => a.position - b.position).map((s) => (
                  <Text key={s.id} color="textSecondary" tabular>
                    {w(s.weight_kg)} {unit} × {s.reps}
                    {s.is_pr ? ' · PR' : ''}
                  </Text>
                ))}
              </Card>
            ))
          )
        ) : null}
        {tab === 'progress' ? (
          <>
            <Row gap={spacing.md}>
              <Card style={{ flex: 1 }}>
                <Label>Best set</Label>
                <Text weight="bold" size="lg">
                  {best ? `${w(best.weight_kg)} × ${best.reps}` : '—'}
                </Text>
              </Card>
              <Card style={{ flex: 1 }}>
                <Label>Est. 1RM</Label>
                <Text weight="bold" size="lg">
                  {best ? `${w(estimate1RM(best.weight_kg, best.reps))} ${unit}` : '—'}
                </Text>
              </Card>
              <Card style={{ flex: 1 }}>
                <Label>Heaviest</Label>
                <Text weight="bold" size="lg">
                  {heaviest ? `${w(heaviest)} ${unit}` : '—'}
                </Text>
              </Card>
            </Row>
            <Card style={{ gap: spacing.sm }}>
              <Label>Personal records</Label>
              {prs.length === 0 ? (
                <Text size="sm" color="textSecondary">
                  No PRs yet. A PR is a working set that beats your best estimated 1RM.
                </Text>
              ) : (
                prs.map((s) => (
                  <Row key={s.id} style={{ justifyContent: 'space-between' }}>
                    <Text tabular onPress={() => router.push({ pathname: '/workout/[id]', params: { id: s.workout_id } })}>
                      {w(s.weight_kg)} {unit} × {s.reps}
                    </Text>
                    <Text size="sm" color="textSecondary">
                      {formatShortDate(s.performed_at)} · 1RM {w(estimate1RM(s.weight_kg, s.reps))}
                    </Text>
                  </Row>
                ))
              )}
            </Card>
            <Card style={{ gap: spacing.sm }}>
              <Label>Estimated 1RM per workout</Label>
              <LineChart
                series={[{ points: timeline.map((p) => ({ x: new Date(p.date).getTime(), y: weightToDisplay(p.e1rm, unit) })), color: 'workouts', dots: true }]}
                formatY={(v) => trimNumber(v, 0)}
                formatX={(x) => formatShortDate(new Date(x))}
              />
              <Text size="xs" color="textMuted">
                Epley formula: weight × (1 + reps / 30), best working set of each workout.
              </Text>
            </Card>
          </>
        ) : null}
      </Screen>
    </>
  );
}
