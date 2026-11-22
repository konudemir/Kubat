import { useKeepAwake } from 'expo-keep-awake';
import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, EmptyState, Screen, Text, useFontStyle } from '@/components';
import { finishWorkout } from '@/features/workouts/api/mutations';
import { ExerciseCard } from '@/features/workouts/components/ExerciseCard';
import { REST_DOCK_SPACE, RestDock } from '@/features/workouts/components/Timers';
import { WorkoutHeader } from '@/features/workouts/components/WorkoutHeader';
import { cancelRestDone, ensureNotificationPermission } from '@/features/workouts/logic/restNotifications';
import { supersetInfo, useActiveWorkout } from '@/features/workouts/state/active';
import { useExercisePicker } from '@/features/workouts/state/picker';
import { useRestPrefs } from '@/features/workouts/state/restPrefs';
import { confirm } from '@/lib/confirm';
import { haptic } from '@/lib/haptics';
import { toast } from '@/lib/toast';
import { useSettings } from '@/lib/settings';
import { PastWorkoutTiming } from '@/features/workouts/components/PastWorkoutTiming';
import { font, spacing, useTheme } from '@/theme';

/**
 * Live workout. Pinned header (minimize · time · volume · sets · Finish),
 * exercise cards with SET / PREVIOUS / weight / reps / ✓ rows, and a rest
 * dock at the bottom. Minimize keeps it running in the bar above the tabs.
 */
export default function ActiveWorkoutScreen() {
  useKeepAwake();
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const workout = useActiveWorkout((s) => s.workout);
  const resting = useActiveWorkout((s) => !!s.rest);
  const store = useActiveWorkout();
  const [saving, setSaving] = useState(false);
  const titleFont = useFontStyle('semibold');
  const regular = useFontStyle('regular');
  const units = useSettings((s) => s.units);

  if (!workout) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Workout' }} />
        <EmptyState icon="dumbbell" title="No workout in progress" action="Back" onAction={() => router.back()} />
      </Screen>
    );
  }

  const addExercise = () => {
    void ensureNotificationPermission();
    useExercisePicker.getState().setPicker((e) => store.addExercise(e, useRestPrefs.getState().byExercise[e.id] ?? null));
    router.push({ pathname: '/exercises', params: { pick: '1' } });
  };

  const editing = !!workout.editing;

  const finish = async () => {
    const done = workout.exercises.reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0);
    if (editing && done === 0) return toast.error('Keep at least one completed set, or delete the workout from its page');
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
      const summary = await finishWorkout(workout, units);
      store.discard();
      void cancelRestDone();
      haptic.success();
      if (editing) {
        toast.success('Workout updated');
        router.back();
      } else router.replace({ pathname: '/workout/summary', params: { data: JSON.stringify(summary) } });
    } catch (e) {
      toast.error(`Couldn't save workout: ${e instanceof Error ? e.message : String(e)}`);
      setSaving(false);
    }
  };

  const discard = async () => {
    if (editing ? await confirm('Discard changes?', 'The saved workout stays as it was.', 'Discard') : await confirm('Discard workout?', 'All sets in this workout will be lost.', 'Discard')) {
      store.discard();
      void cancelRestDone();
      router.back();
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ headerShown: false, animation: 'slide_from_bottom' }} />
      <WorkoutHeader workout={workout} onMinimize={() => router.back()} onFinish={() => void finish()} saving={saving} finishLabel={editing ? 'Save' : 'Finish'} />
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: insets.bottom + spacing.xxl + (resting ? REST_DOCK_SPACE : 0) }}>
          {workout.durationOverride ? <PastWorkoutTiming /> : null}
          <View style={{ gap: spacing.xs, paddingBottom: spacing.sm }}>
            <TextInput
              value={workout.name}
              onChangeText={store.rename}
              style={[{ color: c.text, fontSize: font.lg, paddingVertical: 0 }, titleFont]}
              placeholder="Workout name"
              placeholderTextColor={c.textMuted}
              accessibilityLabel="Workout name"
            />
            <TextInput
              value={workout.notes}
              onChangeText={store.setNotes}
              placeholder="Add a note"
              placeholderTextColor={c.textMuted}
              multiline
              style={[{ color: c.textSecondary, fontSize: font.sm, paddingVertical: 0 }, regular]}
              accessibilityLabel="Workout notes"
            />
          </View>
          {workout.exercises.length === 0 ? (
            <EmptyState icon="plus-circle" title="No exercises yet" message="Add one to start logging sets." />
          ) : (
            workout.exercises.map((ex, i) => (
              <ExerciseCard
                key={ex.id}
                ex={ex}
                workoutId={workout.id}
                index={i}
                count={workout.exercises.length}
                superset={supersetInfo(workout.exercises, ex.id)}
                canLinkNext={i < workout.exercises.length - 1}
              />
            ))
          )}
          <Button title="Add exercise" icon="plus" large variant={workout.exercises.length ? 'secondary' : 'primary'} onPress={addExercise} />
          <Button title={editing ? 'Discard changes' : 'Discard workout'} variant="ghost" onPress={() => void discard()} />
          <Text size="xs" color="textMuted" align="center">
            {editing
              ? 'Editing a saved workout. Change anything, then Save. Unticked sets are removed.'
              : workout.durationOverride
                ? `Logging a past workout (${Math.round(workout.durationOverride / 60)} min). Tick the sets you did, then Finish.`
                : 'Saved on your phone as you go.'}
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
      <RestDock />
    </View>
  );
}
