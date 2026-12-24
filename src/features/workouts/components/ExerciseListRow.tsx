import { memo } from 'react';
import { View } from 'react-native';

import { Text } from '@/components';
import { Pressable } from '@/components/Pressable';
import { t } from '@/lib/i18n';
import { spacing, useTheme } from '@/theme';
import { equipmentLabel, musclesLabel } from '../exercises';
import type { Exercise } from '../types';
import { ExerciseAnimation } from './ExerciseAnimation';

const THUMB = 64;

/** One row of the exercise library. Memoized: typing in the search must not redraw rows that stay. */
export const ExerciseListRow = memo(ExerciseListRowView);

function ExerciseListRowView({ e, picking, onPress }: { e: Exercise; picking: boolean; onPress: (e: Exercise) => void }) {
  const { c } = useTheme();
  return (
    <Pressable
      onPress={() => onPress(e)}
      accessibilityRole="button"
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm, backgroundColor: pressed ? c.surfaceRaised : c.transparent })}>
      <ExerciseAnimation exerciseId={e.id} size={THUMB} still />
      <View style={{ flex: 1 }}>
        <Text weight="semibold">{e.name}</Text>
        <Text size="sm" color="textSecondary">
          {musclesLabel(e.primaryMuscles) || '—'} · {equipmentLabel(e.equipment)}
          {e.tracking === 'cardio' ? ` · ${t('Cardio')}` : e.tracking === 'duration' ? ` · ${t('Timed')}` : e.tracking === 'bodyweight' ? ` · ${t('Bodyweight')}` : ''}
          {e.custom ? ` · ${t('Custom')}` : ''}
        </Text>
      </View>
      {picking ? <Text color="accent" weight="bold" size="lg">+</Text> : null}
    </Pressable>
  );
}
