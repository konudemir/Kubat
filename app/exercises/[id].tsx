import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Button, Card, EmptyState, IconButton, Screen, Segmented, SkeletonList, Text } from '@/components';
import { deleteCustomExercise } from '@/features/workouts/api/mutations';
import { useExerciseSets } from '@/features/workouts/api/queries';
import { ExerciseAnimation } from '@/features/workouts/components/ExerciseAnimation';
import { useExerciseLibrary } from '@/features/workouts/exercises';
import { ExerciseProgress } from '@/features/workouts/components/ExerciseProgress';
import { ExerciseAbout } from '@/features/workouts/components/ExerciseAbout';
import { ExerciseAlternatives } from '@/features/workouts/components/AlternativesEditor';
import { shareExercise } from '@/features/workouts/share/api';
import { useExerciseUnit } from '@/features/workouts/useExerciseUnit';
import { spacing } from '@/theme';
import { setLabel } from '@/features/workouts/logic/tracking';
import { confirm } from '@/lib/confirm';
import { formatShortDate } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { t } from '@/lib/i18n';
import { useSettled } from '@/lib/useSettled';
import { router } from '@/lib/nav';
import { cmp } from '@/lib/order';

type Tab = 'about' | 'history' | 'progress';

export default function ExerciseDetail() {
  const { id, tab: initialTab } = useLocalSearchParams<{ id: string; tab?: Tab }>();
  const distance = useSettings((s) => s.units.distance);
  const units = { weight: useExerciseUnit(id), distance };
  const { byId } = useExerciseLibrary();
  const ex = byId.get(id);
  const sets = useExerciseSets(id);
  // The picture and muscles show at once; the long cards below follow when the slide is done.
  const settled = useSettled();
  const [tab, setTab] = useState<Tab>(initialTab === 'history' || initialTab === 'progress' ? initialTab : 'about');
  const tracking = ex?.tracking ?? 'weight_reps';
  const history = useMemo(
    () => (sets.data ?? []).map((s) => ({ ...s, weight_kg: Number(s.weight_kg), distance_m: s.distance_m === null || s.distance_m === undefined ? null : Number(s.distance_m) })),
    [sets.data],
  );

  const byWorkout = useMemo(() => {
    const m = new Map<string, typeof history>();
    for (const s of history) {
      const list = m.get(s.workout_id);
      if (list) list.push(s);
      else m.set(s.workout_id, [s]);
    }
    return [...m.values()].sort((a, b) => cmp(b[0].performed_at, a[0].performed_at));
  }, [history]);

  const name = ex?.name ?? t('Exercise');
  return (
    <>
      <Stack.Screen options={{ title: name, headerRight: () => (ex ? <IconButton icon="share-2" onPress={() => void shareExercise(ex)} label={t('Share exercise')} /> : null) }} />
      <Screen onRefresh={() => sets.refetch()} refreshing={sets.isRefetching}>
        <Segmented<Tab>
          value={tab}
          onChange={setTab}
          options={[
            { value: 'about', label: t('About') },
            { value: 'history', label: t('History') },
            { value: 'progress', label: t('Progress') },
          ]}
        />
        {tab === 'about' ? (
          <>
            <View style={{ alignItems: 'center' }}>
              <ExerciseAnimation exerciseId={id} size={300} />
            </View>
            {ex ? <ExerciseAbout ex={ex} full={settled} /> : null}
            {ex && settled ? (
              <Card style={{ gap: spacing.sm }}>
                <Text weight="semibold">{t('Alternatives')}</Text>
                <ExerciseAlternatives exerciseId={id} />
              </Card>
            ) : null}
            {ex?.custom && settled ? (
              <Button
                title={t('Delete custom exercise')}
                variant="danger"
                onPress={async () => {
                  if (await confirm(t('Delete exercise?'), t('Past workouts keep their sets.'))) {
                    deleteCustomExercise(id);
                    router.back();
                  }
                }}
              />
            ) : null}
          </>
        ) : null}
        {tab === 'history' ? (
          sets.isLoading ? (
            <SkeletonList />
          ) : byWorkout.length === 0 ? (
            <EmptyState icon="clock" title={t('No history yet')} message={t('Complete a set of this exercise to see it here.')} />
          ) : (
            byWorkout.map((list) => (
              <Card key={list[0].workout_id} onPress={() => router.push({ pathname: '/workout/[id]', params: { id: list[0].workout_id } })} style={{ gap: 2 }}>
                <Text weight="semibold">{formatShortDate(list[0].performed_at)}</Text>
                {[...list].sort((a, b) => a.position - b.position).map((s) => (
                  <Text key={s.id} color="textSecondary" tabular>
                    {s.set_type === 'warmup' ? 'W · ' : s.set_type === 'drop' ? 'D · ' : s.set_type === 'failure' ? 'F · ' : ''}
                    {setLabel(tracking, s, units.weight, units.distance)}
                    {s.is_pr ? ` · ${t('PR')}` : ''}
                  </Text>
                ))}
              </Card>
            ))
          )
        ) : null}
        {tab === 'progress' ? <ExerciseProgress tracking={tracking} history={history} units={units} /> : null}
      </Screen>
    </>
  );
}
