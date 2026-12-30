import { Switch, View } from 'react-native';

import { Card, Text } from '@/components';
import { save } from '@/lib/db';
import type { SetRow, WorkoutRow } from '@/lib/db-types';
import { t } from '@/lib/i18n';
import { spacing, useTheme } from '@/theme';
import { useExerciseLibrary } from '../exercises';
import { coreWorkoutIds } from '../logic/core';

/** Workout page: Kubat's guess whether this is a core workout; switching it saves the user's own answer. */
export function CoreWorkoutRow({ workout, sets }: { workout: WorkoutRow; sets: readonly SetRow[] }) {
  const { c } = useTheme();
  const { byId } = useExerciseLibrary();
  const on = coreWorkoutIds(sets, (id) => byId.get(id), [workout]).has(workout.id);
  return (
    <Card style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
      <View style={{ flex: 1 }}>
        <Text>{t('Core workout')}</Text>
        <Text size="xs" color="textSecondary">
          {t('Counts toward your core goal')}
        </Text>
      </View>
      <Switch
        value={on}
        onValueChange={(v) => save('workouts', { ...workout, is_core: v })}
        trackColor={{ true: c.accent, false: c.border }}
        thumbColor={c.white}
        accessibilityLabel={t('Core workout')}
      />
    </Card>
  );
}
