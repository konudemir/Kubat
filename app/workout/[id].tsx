import { router, Stack, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { Button, Card, EmptyState, IconButton, Label, Row, Screen, SkeletonList, Text } from '@/components';
import { deleteWorkout, saveTemplate, workoutToActive, workoutToTemplate } from '@/features/workouts/api/mutations';
import { useTemplates, useWorkoutExercises, useWorkouts, useWorkoutSets } from '@/features/workouts/api/queries';
import { estimate1RM } from '@/features/workouts/logic/strength';
import { useActiveWorkout } from '@/features/workouts/state/active';
import { confirm } from '@/lib/confirm';
import { formatDateTime, formatDurationShort } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { toast } from '@/lib/toast';
import { formatWeight, trimNumber, weightToDisplay } from '@/lib/units';
import { spacing } from '@/theme';

export default function WorkoutDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const unit = useSettings((s) => s.units.weight);
  const workouts = useWorkouts();
  const exQ = useWorkoutExercises(id);
  const setQ = useWorkoutSets(id);
  const templates = useTemplates();
  const w = workouts.data?.find((x) => x.id === id);
  const exRows = exQ.data ?? [];
  const setRows = setQ.data ?? [];

  if (workouts.isLoading || exQ.isLoading) return <Screen><SkeletonList /></Screen>;
  if (!w) return <Screen><EmptyState icon="alert-circle-outline" title="Workout not found" /></Screen>;

  const remove = async () => {
    if (await confirm('Delete workout?', w.name)) {
      deleteWorkout(w.id, exRows, setRows);
      router.back();
    }
  };

  const repeat = async () => {
    const st = useActiveWorkout.getState();
    if (st.workout && !(await confirm('Replace current workout?', `"${st.workout.name}" is in progress.`, 'Replace'))) return;
    st.start({ name: w.name, exercises: workoutToActive(exRows, setRows) });
    router.push('/workout/active');
  };

  return (
    <>
      <Stack.Screen options={{ title: w.name, headerRight: () => <IconButton icon="trash-outline" color="danger" onPress={remove} label="Delete workout" /> }} />
      <Screen onRefresh={() => (exQ.refetch(), setQ.refetch())} refreshing={exQ.isRefetching}>
        <Text color="textSecondary">{formatDateTime(w.started_at)}</Text>
        <Row gap={spacing.md}>
          <Stat label="Duration" value={formatDurationShort(w.duration_seconds)} />
          <Stat label="Volume" value={formatWeight(Number(w.total_volume_kg), unit, 0)} />
          <Stat label="PRs" value={String(w.pr_count)} />
        </Row>
        {w.notes ? <Text color="textSecondary">{w.notes}</Text> : null}
        {exRows.map((e) => (
          <Card key={e.id} style={{ gap: spacing.xs }}>
            <Text weight="bold" color="accent" onPress={() => router.push({ pathname: '/exercises/[id]', params: { id: e.exercise_id } })}>
              {e.exercise_name}
            </Text>
            {e.notes ? (
              <Text size="sm" color="textSecondary">
                {e.notes}
              </Text>
            ) : null}
            {setRows
              .filter((s) => s.workout_exercise_id === e.id)
              .map((s, i) => (
                <View key={s.id} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text tabular>
                    {s.set_type === 'warmup' ? 'W' : i + 1}. {trimNumber(weightToDisplay(Number(s.weight_kg), unit), 1)} {unit} × {s.reps}
                    {s.is_pr ? '  🏆' : ''}
                  </Text>
                  <Text size="sm" color="textMuted" tabular>
                    1RM ≈ {trimNumber(weightToDisplay(estimate1RM(Number(s.weight_kg), s.reps), unit), 1)}
                  </Text>
                </View>
              ))}
          </Card>
        ))}
        <Button title="Repeat this workout" icon="repeat" onPress={repeat} />
        <Button
          title="Save as template"
          icon="bookmark-outline"
          variant="secondary"
          onPress={() => {
            saveTemplate({ name: w.name }, workoutToTemplate(exRows, setRows), [], templates.data?.length ?? 0);
            toast.success('Template saved');
          }}
        />
      </Screen>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card style={{ flex: 1 }}>
      <Label>{label}</Label>
      <Text weight="bold" size="lg">
        {value}
      </Text>
    </Card>
  );
}
