import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Card, ProgressBar, Text } from '@/components';
import { useSetsBetween } from '@/features/workouts/api/queries';
import { muscleLabel, useExerciseLibrary } from '@/features/workouts/exercises';
import { daysBetween } from '@/lib/dates';
import { t } from '@/lib/i18n';
import { trimNumber } from '@/lib/units';
import { spacing } from '@/theme';
import { ALL_START } from '../logic/aggregate';
import { setsPerMuscle } from '../logic/muscles';

const SHOW = 8;

/** Progress → Strength: working sets per muscle per week in the range (primary 1, secondary ½). */
export function MuscleVolumeCard({ start, end }: { start: string; end: string }) {
  const sets = useSetsBetween(start, end);
  const { byId } = useExerciseLibrary();
  const [all, setAll] = useState(false);
  const rows = useMemo(() => {
    const list = sets.data ?? [];
    const first = start === ALL_START ? (list[0]?.performed_at.slice(0, 10) ?? end) : start;
    return setsPerMuscle(list, (id) => byId.get(id), daysBetween(first, end) + 1);
  }, [sets.data, byId, start, end]);
  if (rows.length === 0) return null;
  const max = Math.max(...rows.map((r) => r.perWeek), 1);
  const shown = all ? rows : rows.slice(0, SHOW);
  return (
    <Card style={{ gap: spacing.md }}>
      <View style={{ gap: spacing.xs }}>
        <Text weight="semibold">{t('Sets per muscle per week')}</Text>
        <Text size="xs" color="textSecondary">
          {t('Working sets; a muscle that only helps counts half. Around 10–20 a week is a common target for growth.')}
        </Text>
      </View>
      {shown.map((r) => (
        <View key={r.muscle} style={{ gap: spacing.xs }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text size="sm">{muscleLabel(r.muscle)}</Text>
            <Text size="sm" weight="semibold">
              {trimNumber(r.perWeek, 1)}
            </Text>
          </View>
          <ProgressBar value={r.perWeek} max={max} color="workouts" />
        </View>
      ))}
      {rows.length > SHOW ? (
        <Text size="sm" weight="semibold" color="accent" onPress={() => setAll(!all)}>
          {all ? t('Show less') : t('Show all {n}', { n: rows.length })}
        </Text>
      ) : null}
    </Card>
  );
}
