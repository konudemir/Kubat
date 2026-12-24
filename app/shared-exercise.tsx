import { Stack, useLocalSearchParams } from 'expo-router';
import { useRef } from 'react';
import { Linking, Platform, View } from 'react-native';

import { Button, EmptyState, Screen, Text } from '@/components';
import { nameKey } from '@/features/import/logic/workouts';
import { saveCustomExercise } from '@/features/workouts/api/mutations';
import { ExerciseAbout } from '@/features/workouts/components/ExerciseAbout';
import { ExerciseAnimation } from '@/features/workouts/components/ExerciseAnimation';
import { builtinExercise, useExerciseLibrary } from '@/features/workouts/exercises';
import { appLink, decodeShared, type SharedExercise } from '@/features/workouts/share/logic';
import { stableUuid } from '@/features/workouts/logic/starterTemplates';
import type { Exercise } from '@/features/workouts/types';
import { t } from '@/lib/i18n';
import { router } from '@/lib/nav';
import { useSession } from '@/lib/session';
import { toast } from '@/lib/toast';
import { spacing } from '@/theme';

/** Someone shared an exercise (link): look at it, signed in or not, and add it to your own. */
export default function SharedExerciseScreen() {
  const params = useLocalSearchParams<{ d?: string; '#'?: string }>();
  const signedIn = useSession((s) => !!s.session);
  // Web links carry the exercise after "#" (never sent to the server), the app link in ?d=.
  const code = params.d ?? params['#'] ?? (Platform.OS === 'web' ? window.location.hash.slice(1) : undefined);
  const shared = decodeShared(code);
  const ex = shared ? toExercise(shared) : null;
  const title = <Stack.Screen options={{ title: t('Shared exercise') }} />;

  if (!shared || !ex || !code) {
    return (
      <Screen>
        {title}
        <EmptyState icon="dumbbell" title={t('This link doesn’t work')} message={t('Part of it may be missing, or it needs a newer Kubat. Ask for the link again.')} />
        <Button title={t('Go to Kubat')} variant="secondary" onPress={() => router.replace('/')} />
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
        {signedIn ? <AddOrOpen shared={shared} ex={ex} code={code} /> : <SignInHint />}
        {isAndroidBrowser() ? <Button title={t('Open in the Android app')} icon="link" variant="secondary" onPress={() => void Linking.openURL(appLink(code)).catch(() => {})} /> : null}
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
  const open = (id: string) => {
    const page = { pathname: '/exercises/[id]' as const, params: { id } };
    if (router.canGoBack()) return router.replace(page);
    // Opened straight from the link: put the Workouts tab underneath, so there is a way back into the app.
    router.replace('/workouts');
    setTimeout(() => router.push(page), 0);
  };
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

function SignInHint() {
  return (
    <>
      <Text color="textSecondary">{t('To add it to your exercises, sign in to Kubat and then open this link again.')}</Text>
      <Button title={t('Sign in')} large onPress={() => router.push('/sign-in')} />
    </>
  );
}

function toExercise(s: SharedExercise): Exercise | null {
  if (s.kind === 'builtin') return builtinExercise(s.id) ?? null;
  return { ...s, id: 'shared', category: 'strength', custom: true, tips: [], mistakes: [] };
}

const isAndroidBrowser = () => Platform.OS === 'web' && /Android/i.test(navigator.userAgent);
