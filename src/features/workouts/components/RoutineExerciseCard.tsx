import { View } from 'react-native';

import { Card, Icon, Text } from '@/components';
import { formatDuration } from '@/lib/dates';
import { t, tp } from '@/lib/i18n';
import type { DistanceUnit, WeightUnit } from '@/lib/units';
import { icon, spacing, useTheme } from '@/theme';
import { setLabel, setTypeTag } from '../logic/tracking';
import type { TemplateSet, Tracking } from '../types';
import { ExerciseAnimation } from './ExerciseAnimation';

/** One exercise of a saved (or shared) workout: picture, name, rest and every planned set. */
export function RoutineExerciseCard({
  exerciseId,
  name,
  sets,
  tracking,
  units,
  restSeconds,
  supersetLabel,
  notes,
  onPress,
}: {
  exerciseId: string;
  name: string;
  sets: readonly TemplateSet[];
  tracking: Tracking;
  units: { weight: WeightUnit; distance: DistanceUnit };
  restSeconds: number;
  supersetLabel?: string;
  notes?: string | null;
  onPress?: () => void;
}) {
  const { c } = useTheme();
  let n = 0;
  return (
    <Card onPress={onPress} style={{ gap: spacing.md }}>
      {supersetLabel ? <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, backgroundColor: c.workouts }} /> : null}
      {supersetLabel ? (
        <Text size="xs" weight="semibold" color="workouts">
          {t('Superset {letter}', { letter: supersetLabel })}
        </Text>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <ExerciseAnimation exerciseId={exerciseId} size={56} still />
        <View style={{ flex: 1 }}>
          <Text weight="semibold" numberOfLines={2}>
            {name}
          </Text>
          <Text size="xs" color="textSecondary">
            {tp(sets.length, '{n} set', '{n} sets')} · {t('rest {time}', { time: formatDuration(restSeconds) })}
          </Text>
        </View>
        {onPress ? <Icon name="chevron-right" size={icon.sm} tone="textMuted" /> : null}
      </View>
      <View style={{ gap: spacing.xs }}>
        {sets.map((s, i) => {
          const type = s.type ?? 'normal';
          if (type !== 'warmup') n++;
          return (
            <View key={i} style={{ flexDirection: 'row' }}>
              <Text size="sm" color={type === 'normal' ? 'textSecondary' : type === 'warmup' ? 'warning' : 'danger'} style={{ width: spacing.xxl + spacing.sm }}>
                {setTypeTag(type) || String(n)}
              </Text>
              <Text size="sm" style={{ flex: 1 }}>
                {tracking === 'weight_reps' && s.weight_kg === null
                  ? `${s.reps ?? '—'} ${t('reps')}`
                  : setLabel(tracking, { weight_kg: s.weight_kg, reps: s.reps, duration_seconds: s.duration_seconds ?? null, distance_m: s.distance_m ?? null }, units.weight, units.distance)}
              </Text>
            </View>
          );
        })}
      </View>
      {notes ? (
        <Text size="xs" color="textSecondary">
          {notes}
        </Text>
      ) : null}
    </Card>
  );
}
