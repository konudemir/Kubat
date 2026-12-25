import { Stack } from 'expo-router';
import { useRef } from 'react';
import { View } from 'react-native';

import { Button, Screen, Text } from '@/components';
import { nameKey } from '@/features/import/logic/workouts';
import { saveCustomExercise } from '@/features/workouts/api/mutations';
import { ExerciseAbout } from '@/features/workouts/components/ExerciseAbout';
import { ExerciseAnimation } from '@/features/workouts/components/ExerciseAnimation';
import { builtinExercise, useExerciseLibrary } from '@/features/workouts/exercises';
import { BrokenLink, openFromLink, OpenInApp, SignInHint, useShareCode } from '@/features/workouts/share/SharedBits';
import { decodeShared, type SharedExercise } from '@/features/workouts/share/logic';
import { stableUuid } from '@/features/workouts/logic/starterTemplates';
import type { Exercise } from '@/features/workouts/types';
import { t } from '@/lib/i18n';
import { router } from '@/lib/nav';
import { useSession } from '@/lib/session';
import { toast } from '@/lib/toast';
import { spacing } from '@/theme';

/** Someone shared an exercise (link): look at it, signed in or not, and add it to your own. */
export default function SharedExerciseScreen() {
  const signedIn = useSession((s) => !!s.session);
  const code = useShareCode();
  const shared = decodeShared(code);
  const ex = shared ? toExercise(shared) : null;
  const title = <Stack.Screen options={{ title: t('Shared exercise') }} />;

  if (!shared || !ex || !code) {
    return (
      <Screen>
        {title}
        <BrokenLink />
      </Screen>
    );
  }
  return (
    <Screen>
      {title}
      <Text size="xl" weight="bold">
        {ex.name}
      </Text>
      {shared.kind === 'builtin' ? (
        <View style={{ alignItems: 'center' }}>
          <ExerciseAnimation exerciseId={ex.id} size={300} />
        </View>
      ) : null}
      <View style={{ gap: spacing.sm }}>
        {signedIn ? <AddOrOpen shared={shared} ex={ex} code={code} /> : <SignInHint text={t('To add it to your exercises, sign in to Kubat and then open this link again.')} />}
        <OpenInApp code={code} />
      </View>
      <ExerciseAbout ex={ex} />
      {signedIn && !router.canGoBack() ? <Button title={t('Go to Kubat')} variant="ghost" onPress={() => router.replace('/')} /> : null}
    </Screen>
  );
}

function AddOrOpen({ shared, ex, code }: { shared: SharedExercise; ex: Exercise; code: string }) {
  const userId = useSession((s) => s.session?.user.id);
  const { list, loading } = useExerciseLibrary();
  const mine = shared.kind === 'builtin' ? ex : list.find((e) => nameKey(e.name) === nameKey(ex.name));
  const added = useRef(false);
  const open = (id: string) => openFromLink({ pathname: '/exercises/[id]', params: { id } });
  if (mine) {
    return (
      <>
        <Text color="textSecondary">{shared.kind === 'builtin' ? t('This exercise is already in Kubat.') : t('You already have an exercise with this name.')}</Text>
        <Button title={t('Open exercise')} icon="dumbbell" large onPress={() => open(mine.id)} />
      </>
    );
  }
  const add = () => {
    if (shared.kind !== 'custom' || added.current) return;
    added.current = true;
    // Same link = same id, so adding it twice (double tap, second phone) keeps one exercise.
    const id = saveCustomExercise({ ...shared, id: stableUuid(`${userId}:shared:${code}`) });
    toast.success(t('Added to your exercises'));
    open(id);
  };
  return <Button title={t('Add to my exercises')} icon="plus" large loading={loading} onPress={add} />;
}

function toExercise(s: SharedExercise): Exercise | null {
  if (s.kind === 'builtin') return builtinExercise(s.id) ?? null;
  return { ...s, id: 'shared', category: 'strength', custom: true, tips: [], mistakes: [] };
}
