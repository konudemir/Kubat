import { useKeepAwake } from 'expo-keep-awake';
import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { Button, EmptyState, Screen, Text, useFontStyle } from '@/components';
import { finishWorkout } from '@/features/workouts/api/mutations';
import { ExerciseCard } from '@/features/workouts/components/ExerciseCard';
import { ElapsedTimer, RestTimerBar } from '@/features/workouts/components/Timers';
import { cancelRestDone, ensureNotificationPermission } from '@/features/workouts/logic/restNotifications';
import { useActiveWorkout } from '@/features/workouts/state/active';
import { useExercisePicker } from '@/features/workouts/state/picker';
import { useRestPrefs } from '@/features/workouts/state/restPrefs';
import { confirm } from '@/lib/confirm';
import { formatDateTime } from '@/lib/dates';
import { toast } from '@/lib/toast';
import { font, spacing, useTheme } from '@/theme';

export default function ActiveWorkoutScreen() {
  useKeepAwake();
  const { c } = useTheme();
  const workout = useActiveWorkout((s) => s.workout);
  const store = useActiveWorkout();
  const [saving, setSaving] = useState(false);
  const heavy = useFontStyle('heavy');
  const regular = useFontStyle('regular');

  if (!workout) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Workout' }} />
        <EmptyState icon="barbell-outline" title="No workout in progress" action="Back" onAction={() => router.back()} />
      </Screen>
    );
  }

  const addExercise = () => {
    void ensureNotificationPermission();
    useExercisePicker.getState().setPicker((e) => store.addExercise(e, useRestPrefs.getState().byExercise[e.id] ?? null));
    router.push({ pathname: '/exercises', params: { pick: '1' } });
  };

  const finish = async () => {
    const done = workout.exercises.reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0);
    const pending = workout.exercises.reduce((n, e) => n + e.sets.filter((s) => !s.done).length, 0);
    if (done === 0) {
      if (await confirm('No completed sets', 'Discard this workout?', 'Discard')) {
        store.discard();
        void cancelRestDone();
        router.back();
      }
      return;
    }
    if (pending > 0 && !(await confirm('Finish workout?', `${pending} unfinished set${pending > 1 ? 's' : ''} will be dropped.`, 'Finish'))) return;
    setSaving(true);
    try {
      const summary = await finishWorkout(workout);
      store.discard();
      void cancelRestDone();
      router.replace({ pathname: '/workout/summary', params: { data: JSON.stringify(summary) } });
    } catch (e) {
      toast.error(`Couldn't save workout: ${e instanceof Error ? e.message : String(e)}`);
      setSaving(false);
    }
  };

  const discard = async () => {
    if (await confirm('Discard workout?', 'All sets in this workout will be lost.', 'Discard')) {
      store.discard();
      void cancelRestDone();
      router.back();
    }
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: '',
          headerLeft: () => (
            <View style={{ paddingHorizontal: spacing.xs }}>
              {workout.durationOverride ? (
                <Text weight="bold" color="accent">
                  Past · {formatDateTime(new Date(workout.startedAt).toISOString())}
                </Text>
              ) : (
                <ElapsedTimer since={workout.startedAt} size="lg" />
              )}
            </View>
          ),
          headerRight: () => (
            <View style={{ paddingHorizontal: spacing.xs }}>
              <Button title="Finish" small onPress={finish} loading={saving} />
            </View>
          ),
        }}
      />
      <Screen footer={<RestTimerBar />}>
        <TextInput
          value={workout.name}
          onChangeText={store.rename}
          style={[{ color: c.text, fontSize: font.xxl, paddingVertical: 0 }, heavy]}
          placeholder="Workout name"
          placeholderTextColor={c.textMuted}
        />
        <TextInput
          value={workout.notes}
          onChangeText={store.setNotes}
          placeholder="Workout notes"
          placeholderTextColor={c.textMuted}
          multiline
          style={[{ color: c.textSecondary, fontSize: font.sm, paddingVertical: 0 }, regular]}
        />
        {workout.exercises.length === 0 ? (
          <EmptyState icon="add-circle-outline" title="Add your first exercise" message="Tap below to pick from the library." />
        ) : (
          workout.exercises.map((ex, i) => <ExerciseCard key={ex.id} ex={ex} workoutId={workout.id} index={i} count={workout.exercises.length} />)
        )}
        <Button title="Add exercise" icon="add" large onPress={addExercise} />
        <View style={{ height: spacing.md }} />
        <Button title="Discard workout" variant="danger" onPress={discard} />
        <Text size="xs" color="textMuted" align="center">
          {workout.durationOverride
            ? `Logging a past workout (${Math.round(workout.durationOverride / 60)} min). Tick the sets you did, then Finish.`
            : 'Your workout is saved on the phone as you go — it survives closing the app.'}
        </Text>
      </Screen>
    </>
  );
}
