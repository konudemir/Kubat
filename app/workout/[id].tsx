import { Stack, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { Button, Card, EmptyState, IconButton, Label, Row, Screen, SkeletonList, Text } from '@/components';
import { deleteWorkout, saveTemplate, workoutToActive, workoutToEditable, workoutToTemplate } from '@/features/workouts/api/mutations';
import { CoreWorkoutRow } from '@/features/workouts/components/CoreWorkoutRow';
import { exerciseDisplayName, useExerciseLibrary } from '@/features/workouts/exercises';
import { setLabel, setTypeTag } from '@/features/workouts/logic/tracking';
import { useTemplates, useWorkoutExercises, useWorkouts, useWorkoutSets } from '@/features/workouts/api/queries';
import { estimate1RM } from '@/features/workouts/logic/strength';
import { useUnitOf } from '@/features/workouts/useExerciseUnit';
import { useActiveWorkout } from '@/features/workouts/state/active';
import { confirm } from '@/lib/confirm';
import { formatDateTime, formatDurationShort } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { toast } from '@/lib/toast';
import { formatWeight, trimNumber, weightToDisplay } from '@/lib/units';
import { spacing } from '@/theme';
import { t } from '@/lib/i18n';
import { router } from '@/lib/nav';

export default function WorkoutDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const units = useSettings((s) => s.units);
  const splitCore = useSettings((s) => s.splitCore);
  const unit = units.weight;
  const unitOf = useUnitOf();
  const { byId } = useExerciseLibrary();
  const trackingOf = (id: string) => byId.get(id)?.tracking ?? 'weight_reps';
  const workouts = useWorkouts();
  const exQ = useWorkoutExercises(id);
  const setQ = useWorkoutSets(id);
  const templates = useTemplates();
  const w = workouts.data?.find((x) => x.id === id);
  const exRows = exQ.data ?? [];
  const setRows = setQ.data ?? [];

  if (workouts.isLoading || exQ.isLoading) return <Screen><SkeletonList /></Screen>;
  if (!w) return <Screen><EmptyState icon="alert" title={t('Workout not found')} /></Screen>;

  const remove = async () => {
    if (await confirm(t('Delete workout?'), w.name, t('Delete'))) {
      deleteWorkout(w.id, exRows, setRows);
      router.back();
    }
  };

  const edit = async () => {
    const st = useActiveWorkout.getState();
    if (st.workout && !(await confirm(st.workout.editing ? t('Stop editing the other workout?') : t('Replace current workout?'), `"${st.workout.name}" is still open.`, 'Replace'))) return;
    st.load(workoutToEditable(w, exRows, setRows, (id) => trackingOf(id)));
    router.push('/workout/active');
  };

  const repeat = async () => {
    const st = useActiveWorkout.getState();
    if (st.workout && !(await confirm(t('Replace current workout?'), t('“{name}” is in progress.', { name: st.workout.name }), t('Replace')))) return;
    st.start({ name: w.name, exercises: workoutToActive(exRows, setRows) });
    router.push('/workout/active');
  };

  return (
    <>
      <Stack.Screen options={{ title: w.name, headerRight: () => <IconButton icon="trash" color="danger" onPress={remove} label={t('Delete workout')} /> }} />
      <Screen onRefresh={() => (exQ.refetch(), setQ.refetch())} refreshing={exQ.isRefetching}>
        <Text color="textSecondary">{formatDateTime(w.started_at)}</Text>
        <Row gap={spacing.md}>
          <Stat label={t('Duration')} value={formatDurationShort(w.duration_seconds)} />
          <Stat label={t('Volume')} value={formatWeight(Number(w.total_volume_kg), unit, 0)} />
          <Stat label={t('PRs')} value={String(w.pr_count)} />
        </Row>
        {w.notes ? <Text color="textSecondary">{w.notes}</Text> : null}
        {splitCore ? <CoreWorkoutRow workout={w} sets={setRows} /> : null}
        {exRows.map((e) => (
          <Card key={e.id} style={{ gap: spacing.xs }}>
            {e.superset_group ? (
              <Text size="xs" weight="semibold" color="workouts">
                {t('Superset {letter}', { letter: supersetLetter(exRows, e.superset_group) })}
              </Text>
            ) : null}
            <Text weight="semibold" onPress={() => router.push({ pathname: '/exercises/[id]', params: { id: e.exercise_id } })}>
              {exerciseDisplayName(e.exercise_id, e.exercise_name)}
            </Text>
            {e.notes ? (
              <Text size="sm" color="textSecondary">
                {e.notes}
              </Text>
            ) : null}
            {(() => {
              const tracking = trackingOf(e.exercise_id);
              let n = 0;
              return setRows
                .filter((s) => s.workout_exercise_id === e.id)
                .sort((a, b) => a.position - b.position)
                .map((s) => {
                  if (s.set_type !== 'warmup') n++;
                  const tag = setTypeTag(s.set_type) || String(n);
                  const vals = { weight_kg: Number(s.weight_kg), reps: s.reps, duration_seconds: s.duration_seconds, distance_m: s.distance_m === null ? null : Number(s.distance_m), set_type: s.set_type };
                  return (
                    <View key={s.id} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md }}>
                      <Text tabular color={s.set_type === 'warmup' ? 'textSecondary' : 'text'}>
                        {tag}. {setLabel(tracking, vals, unitOf(e.exercise_id), units.distance)}
                        {s.is_pr ? ` · ${t('PR')}` : ''}
                      </Text>
                      {tracking === 'weight_reps' && s.set_type !== 'warmup' ? (
                        <Text size="sm" color="textMuted" tabular>
                          {t('1RM')} ≈ {trimNumber(weightToDisplay(estimate1RM(Number(s.weight_kg), s.reps), unitOf(e.exercise_id)), 1)}
                        </Text>
                      ) : null}
                    </View>
                  );
                });
            })()}
          </Card>
        ))}
        <Button title={t('Edit workout')} icon="pencil" variant="secondary" onPress={() => void edit()} />
        <Button title={t('Repeat this workout')} icon="repeat" onPress={repeat} />
        <Button
          title={t('Save as template')}
          icon="bookmark"
          variant="secondary"
          onPress={() => {
            saveTemplate({ name: w.name }, workoutToTemplate(exRows, setRows), [], templates.data?.length ?? 0);
            toast.success(t('Template saved'));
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
      <Text weight="bold" size="lg" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
        {value}
      </Text>
    </Card>
  );
}

/** "A", "B"… by first appearance of the group in the workout. */
function supersetLetter(rows: readonly { superset_group: string | null; position: number }[], group: string): string {
  const order: string[] = [];
  for (const r of [...rows].sort((a, b) => a.position - b.position)) if (r.superset_group && !order.includes(r.superset_group)) order.push(r.superset_group);
  return String.fromCharCode(65 + Math.max(0, order.indexOf(group)));
}
