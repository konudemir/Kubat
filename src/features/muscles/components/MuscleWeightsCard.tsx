import { View } from 'react-native';

import { Card, Label, ProgressBar, Text } from '@/components';
import { t } from '@/lib/i18n';
import { spacing } from '@/theme';
import { muscleWeightsFor } from '../logic/lookup';
import { BODY_MUSCLE_NAMES, type BodyMuscle } from '../logic/regions';

/** Exercise page → About: how much one set works each muscle (the muscle map's numbers). */
export function MuscleWeightsCard({ ex }: { ex: { id: string; primaryMuscles: string[]; secondaryMuscles: string[] } }) {
  const rows = (Object.entries(muscleWeightsFor(ex.id, ex)) as [BodyMuscle, number][]).sort((a, b) => b[1] - a[1]);
  if (!rows.length) return null;
  return (
    <Card style={{ gap: spacing.sm }}>
      <Label>{t('Muscles worked per set')}</Label>
      {rows.map(([m, w]) => (
        <View key={m} style={{ gap: spacing.xs }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text size="sm">{t(BODY_MUSCLE_NAMES[m])}</Text>
            <Text size="sm" color="textSecondary">
              {w >= 1 ? t('Full set') : t('{n} % of a set', { n: Math.round(w * 100) })}
            </Text>
          </View>
          <ProgressBar value={w} max={1} color="workouts" />
        </View>
      ))}
    </Card>
  );
}
