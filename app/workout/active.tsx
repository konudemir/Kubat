import { useKeepAwake } from 'expo-keep-awake';
import { Stack } from 'expo-router';
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, EmptyState, Screen, Text, useFontStyle } from '@/components';
import { finishWorkout } from '@/features/workouts/api/mutations';
import { templateChangeFor, updateTemplateFromWorkout } from '@/features/workouts/api/templateSync';
import { TemplateUpdateSheet } from '@/features/workouts/components/TemplateUpdateSheet';
import type { TemplateUpdateMode } from '@/features/workouts/logic/templateUpdate';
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
import { centeredColumn, font, spacing, useTheme, useWide } from '@/theme';
import { t, tp } from '@/lib/i18n';
import { router } from '@/lib/nav';

/**
 * Live workout. Pinned header (minimize · time · volume · sets · Finish),
 * exercise cards with SET / PREVIOUS / weight / reps / ✓ rows, and a rest
 * dock at the bottom. Minimize keeps it running in the bar above the tabs.
 */
export default function ActiveWorkoutScreen() {
  useKeepAwake();
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  // Desktop web: the session is one centered column (header, sets, rest dock).
  const column = centeredColumn(useWide());
  const workout = useActiveWorkout((s) => s.workout);
  const resting = useActiveWorkout((s) => !!s.rest);
  const store = useActiveWorkout.getState();
  const [saving, setSaving] = useState(false);
  const titleFont = useFontStyle('semibold');
  const regular = useFontStyle('regular');
  const units = useSettings((s) => s.units);
  const [askTemplate, setAskTemplate] = useState(false);
  const answerRef = useRef<((m: TemplateUpdateMode) => void) | null>(null);

  if (!workout) {
    return (
      <Screen>
        <Stack.Screen options={{ title: t('Workout') }} />
        <EmptyState icon="dumbbell" title={t('No workout in progress')} action={t('Back')} onAction={() => router.back()} />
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
    if (editing && done === 0) return toast.error(t('Keep at least one completed set, or delete the workout from its page'));
    const pending = workout.exercises.reduce((n, e) => n + e.sets.filter((s) => !s.done).length, 0);
    if (done === 0) {
      if (await confirm(t('No completed sets'), t('Discard this workout?'), t('Discard'))) {
        store.discard();
        void cancelRestDone();
        router.back();
      }
      return;
    }
    if (pending > 0 && !(await confirm(t('Finish workout?'), tp(pending, '{n} unfinished set will be dropped.', '{n} unfinished sets will be dropped.'), t('Finish')))) return;
    setSaving(true);
    try {
      const summary = await finishWorkout(workout, units);
      if (await templateChangeFor(workout)) {
        const mode = await new Promise<TemplateUpdateMode>((resolve) => {
          answerRef.current = resolve;
          setAskTemplate(true);
        });
        setAskTemplate(false);
        await updateTemplateFromWorkout(workout, mode);
        if (mode !== 'keep') toast.success(t('Template updated'));
      }
      store.discard();
      void cancelRestDone();
      haptic.success();
      if (editing) {
        toast.success(t('Workout updated'));
        router.back();
      } else router.replace({ pathname: '/workout/summary', params: { data: JSON.stringify(summary) } });
    } catch {
      toast.error(t('Couldn’t save the workout. Try again.'));
      setSaving(false);
    }
  };

  const discard = async () => {
    if (editing ? await confirm(t('Discard changes?'), t('The saved workout stays as it was.'), t('Discard')) : await confirm(t('Discard workout?'), t('All sets in this workout will be lost.'), t('Discard'))) {
      store.discard();
      void cancelRestDone();
      router.back();
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ headerShown: false, animation: 'slide_from_bottom' }} />
      <WorkoutHeader workout={workout} onMinimize={() => router.back()} onFinish={() => void finish()} saving={saving} finishLabel={editing ? t('Save') : t('Finish')} />
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={[{ padding: spacing.lg, gap: spacing.md, paddingBottom: insets.bottom + spacing.xxl + (resting ? REST_DOCK_SPACE : 0) }, column]}>
          {workout.durationOverride ? <PastWorkoutTiming /> : null}
          <View style={{ gap: spacing.xs, paddingBottom: spacing.sm }}>
            <TextInput
              value={workout.name}
              onChangeText={store.rename}
              style={[{ color: c.text, fontSize: font.lg, paddingVertical: 0 }, titleFont]}
              placeholder={t('Workout name')}
              placeholderTextColor={c.textMuted}
              accessibilityLabel={t('Workout name')}
            />
            <TextInput
              value={workout.notes}
              onChangeText={store.setNotes}
              placeholder={t('Add a note')}
              placeholderTextColor={c.textMuted}
              multiline
              style={[{ color: c.textSecondary, fontSize: font.sm, paddingVertical: 0 }, regular]}
              accessibilityLabel={t('Workout notes')}
            />
          </View>
          {workout.exercises.length === 0 ? (
            <EmptyState icon="plus-circle" title={t('No exercises yet')} message={t('Add one to start logging sets.')} />
          ) : (
            workout.exercises.map((ex, i) => {
              const group = supersetInfo(workout.exercises, ex.id);
              return (
                <ExerciseCard
                  key={ex.id}
                  ex={ex}
                  workoutId={workout.id}
                  index={i}
                  count={workout.exercises.length}
                  supersetLabel={group?.label ?? null}
                  restAfter={group?.restAfter ?? true}
                  canLinkNext={i < workout.exercises.length - 1}
                />
              );
            })
          )}
          <Button title={t('Add exercise')} icon="plus" large variant={workout.exercises.length ? 'secondary' : 'primary'} onPress={addExercise} />
          <Button title={editing ? t('Discard changes') : t('Discard workout')} variant="ghost" onPress={() => void discard()} />
          <Text size="xs" color="textMuted" align="center">
            {editing
              ? t('Editing a saved workout. Change anything, then Save. Unticked sets are removed.')
              : workout.durationOverride
                ? t('Logging a past workout ({min} min). Tick the sets you did, then Finish.', { min: Math.round(workout.durationOverride / 60) })
                : Platform.OS === 'web'
                  ? t('Saved in this browser as you go.')
                  : t('Saved on your phone as you go.')}
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
      <RestDock />
      <TemplateUpdateSheet name={workout.name} visible={askTemplate} onAnswer={(m) => answerRef.current?.(m)} />
    </View>
  );
}
