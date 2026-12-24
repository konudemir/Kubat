import { Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { FlatList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Chip, ChipRow, Input, Text } from '@/components';
import { ExerciseListRow } from '@/features/workouts/components/ExerciseListRow';
import { equipmentLabel, EQUIPMENT, filterExercises, muscleLabel, MUSCLES, useExerciseLibrary } from '@/features/workouts/exercises';
import { useExercisePicker } from '@/features/workouts/state/picker';
import type { Exercise } from '@/features/workouts/types';
import { spacing, useTheme } from '@/theme';
import { t } from '@/lib/i18n';
import { router } from '@/lib/nav';

/** Exercise library. With ?pick=1 a tap selects the exercise for the caller. */
export default function ExerciseLibrary() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { pick } = useLocalSearchParams<{ pick?: string }>();
  const picking = pick === '1';
  const { list } = useExerciseLibrary();
  const [q, setQ] = useState('');
  const [muscle, setMuscle] = useState<string | null>(null);
  const [equipment, setEquipment] = useState<string | null>(null);
  // The text field and chips answer first; the list follows right after.
  const [dq, dMuscle, dEquipment] = [useDeferredValue(q), useDeferredValue(muscle), useDeferredValue(equipment)];
  const filtered = useMemo(() => filterExercises(list, dq, dMuscle, dEquipment), [list, dq, dMuscle, dEquipment]);
  const usedMuscles = useMemo(() => MUSCLES.filter((m) => list.some((e) => e.primaryMuscles.includes(m))), [list]);
  const usedEquip = useMemo(() => EQUIPMENT.filter((eq) => list.some((e) => e.equipment === eq)), [list]);

  const onPress = useCallback((e: Exercise) => {
    if (picking) {
      useExercisePicker.getState().onPick?.(e);
      useExercisePicker.getState().setPicker(null);
      router.back();
    } else {
      router.push({ pathname: '/exercises/[id]', params: { id: e.id } });
    }
  }, [picking]);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ title: picking ? t('Add exercise') : t('Exercises'), headerRight: () => <Button title={t('New')} icon="plus" small variant="ghost" onPress={() => router.push('/exercises/new')} /> }} />
      <View style={{ padding: spacing.lg, paddingBottom: spacing.sm, gap: spacing.sm }}>
        <Input placeholder={t('Search exercises')} value={q} onChangeText={setQ} autoCorrect={false} />
        <ChipRow>
          <Chip label={t('All muscles')} selected={!muscle} onPress={() => setMuscle(null)} />
          {usedMuscles.map((m) => (
            <Chip key={m} label={muscleLabel(m)} selected={muscle === m} onPress={() => setMuscle(muscle === m ? null : m)} />
          ))}
        </ChipRow>
        <ChipRow>
          <Chip label={t('All equipment')} selected={!equipment} onPress={() => setEquipment(null)} />
          {usedEquip.map((m) => (
            <Chip key={m} label={equipmentLabel(m)} selected={equipment === m} onPress={() => setEquipment(equipment === m ? null : m)} />
          ))}
        </ChipRow>
      </View>
      <FlatList
        data={filtered}
        keyExtractor={(e) => e.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl + insets.bottom }}
        ListEmptyComponent={
          <Text color="textSecondary" align="center" style={{ marginTop: spacing.xl }}>
            {t('No exercises match. Create a custom one with “New”.')}
          </Text>
        }
        renderItem={({ item }) => <ExerciseListRow e={item} picking={picking} onPress={onPress} />}
        initialNumToRender={9}
        maxToRenderPerBatch={6}
        windowSize={7}
      />
    </View>
  );
}
