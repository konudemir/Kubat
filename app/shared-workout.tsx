import { Stack } from 'expo-router';
import { useRef } from 'react';
import { View } from 'react-native';

import { Button, Screen, Text } from '@/components';
import { useTemplates } from '@/features/workouts/api/queries';
import { RoutineExerciseCard } from '@/features/workouts/components/RoutineExerciseCard';
import { builtinExercise, useCustomExercises } from '@/features/workouts/exercises';
import { stableUuid } from '@/features/workouts/logic/starterTemplates';
import { supersetAt } from '@/features/workouts/logic/superset';
import { defaultWeightUnit } from '@/features/workouts/logic/weightUnit';
import { addSharedTemplate } from '@/features/workouts/share/addTemplate';
import { BrokenLink, openFromLink, OpenInApp, SignInHint, useShareCode } from '@/features/workouts/share/SharedBits';
import { decodeTemplate, SHARED_WORKOUT_PATH, type ExerciseRef, type SharedTemplate } from '@/features/workouts/share/template';
import { t, tp } from '@/lib/i18n';
import { router } from '@/lib/nav';
import { useSession } from '@/lib/session';
import { useSettings } from '@/lib/settings';
import { toast } from '@/lib/toast';
import { spacing } from '@/theme';

/** Someone shared a workout (link): look at it, signed in or not, and add it to Your Workouts. */
export default function SharedWorkoutScreen() {
  const signedIn = useSession((s) => !!s.session);
  const units = useSettings((s) => s.units);
  const defaultRest = useSettings((s) => s.defaultRestSeconds);
  const code = useShareCode();
  const shared = decodeTemplate(code);
  const find = (ref: ExerciseRef) => (typeof ref === 'number' ? shared?.custom[ref] : builtinExercise(ref));
  // Bundled exercises this Kubat doesn't have yet are left out.
  const exercises = (shared?.exercises ?? []).filter((e) => find(e.ref));
  const title = <Stack.Screen options={{ title: t('Shared workout') }} />;

  if (!shared || !code || !exercises.length) {
    return (
      <Screen>
        {title}
        <BrokenLink />
      </Screen>
    );
  }
  const missing = shared.exercises.length - exercises.length;
  const groups = exercises.map((e) => ({ supersetId: e.group === null ? null : String(e.group) }));
  return (
    <Screen>
      {title}
      <View style={{ gap: spacing.xs }}>
        <Text size="xl" weight="bold">
          {shared.name}
        </Text>
        <Text size="sm" color="textSecondary">
          {tp(exercises.length, '{n} exercise', '{n} exercises')} · {tp(exercises.reduce((n, e) => n + e.sets.length, 0), '{n} set', '{n} sets')}
        </Text>
        {missing ? (
          <Text size="sm" color="warning">
            {tp(missing, '{n} exercise needs a newer Kubat and is left out.', '{n} exercises need a newer Kubat and are left out.')}
          </Text>
        ) : null}
      </View>
      <View style={{ gap: spacing.sm }}>
        {signedIn ? <AddOrOpen shared={{ ...shared, exercises }} code={code} /> : <SignInHint text={t('To add it to your workouts, sign in to Kubat and then open this link again.')} />}
        <OpenInApp code={code} path={SHARED_WORKOUT_PATH} />
      </View>
      {exercises.map((e, i) => {
        const ex = find(e.ref)!;
        return (
          <RoutineExerciseCard
            key={i}
            exerciseId={String(e.ref)}
            name={ex.name}
            sets={e.sets}
            tracking={ex.tracking}
            units={{ weight: defaultWeightUnit(ex, units.weight), distance: units.distance }}
            restSeconds={e.restSeconds ?? defaultRest}
            supersetLabel={supersetAt(groups, i)?.label}
          />
        );
      })}
      {signedIn && !router.canGoBack() ? <Button title={t('Go to Kubat')} variant="ghost" onPress={() => router.replace('/')} /> : null}
    </Screen>
  );
}

function AddOrOpen({ shared, code }: { shared: SharedTemplate; code: string }) {
  const userId = useSession((s) => s.session?.user.id);
  const templates = useTemplates();
  const custom = useCustomExercises();
  const added = useRef(false);
  // Same link = same id: opening it again finds the copy (edited or not) instead of adding a second one.
  const id = stableUuid(`${userId}:shared-workout:${code}`);
  const open = () => openFromLink({ pathname: '/workout/routine/[id]', params: { id } });
  if (templates.data?.some((x) => x.id === id) && !added.current) {
    return (
      <>
        <Text color="textSecondary">{t('You already added this workout.')}</Text>
        <Button title={t('Open workout')} icon="dumbbell" large onPress={open} />
      </>
    );
  }
  const add = () => {
    if (added.current) return;
    added.current = true;
    addSharedTemplate(id, shared, custom.data ?? [], templates.data?.length ?? 0);
    toast.success(t('Added to your workouts'));
    open();
  };
  return (
    <>
      <Button title={t('Add to my workouts')} icon="plus" large loading={!templates.data || !custom.data} onPress={add} />
      <Text size="xs" color="textMuted">
        {t('Weights are not part of the link. Fill in your own.')}
      </Text>
    </>
  );
}
