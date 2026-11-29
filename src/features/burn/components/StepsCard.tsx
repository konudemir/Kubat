import { View } from 'react-native';

import { Card, Chip, ChipRow, Icon, Label, NumberCell, Segmented, Text } from '@/components';
import { t } from '@/lib/i18n';
import { formatDistance, groupNumber, parseDecimal, type DistanceUnit } from '@/lib/units';
import { icon, spacing } from '@/theme';
import type { BurnSummary, StepPace } from '../logic/calc';

const PRESETS = [3000, 5000, 8000, 10000, 12000, 15000];

type Props = {
  steps: number;
  onSteps: (n: number) => void;
  pace: StepPace;
  onPace: (p: StepPace) => void;
  summary: BurnSummary;
  distanceUnit: DistanceUnit;
};

/** Steps from a phone or watch → distance, walking time and calories. */
export function StepsCard({ steps, onSteps, pace, onPace, summary, distanceUnit }: Props) {
  const s = summary.steps;
  return (
    <Card style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <Icon name="footprints" size={icon.md} tone="water" />
        <Label style={{ flex: 1 }}>{t('Steps')}</Label>
        <View style={{ width: 120 }}>
          <NumberCell width="100%" decimal={false} value={steps ? String(steps) : ''} placeholder="0" accessibilityLabel={t('Steps')} onChangeText={(v) => onSteps(Math.min(100000, Math.max(0, Math.round(parseDecimal(v) ?? 0))))} />
        </View>
      </View>
      <ChipRow>
        {PRESETS.map((n) => (
          <Chip key={n} small label={groupNumber(n)} selected={steps === n} onPress={() => onSteps(n)} />
        ))}
      </ChipRow>
      <View style={{ gap: spacing.xs }}>
        <Text size="xs" color="textSecondary">
          {t('How did you mostly walk?')}
        </Text>
        <Segmented
          small
          options={[
            { value: 'slow', label: t('Slow') },
            { value: 'normal', label: t('Normal') },
            { value: 'brisk', label: t('Brisk') },
          ]}
          value={pace}
          onChange={onPace}
        />
      </View>
      {steps > 0 ? (
        <Text size="sm" color="textSecondary">
          {t('≈ {distance} · {min} min of walking · {kcal} kcal', {
            distance: formatDistance(s.distanceM, distanceUnit, 1),
            min: Math.round(s.minutes),
            kcal: groupNumber(s.net),
          })}
        </Text>
      ) : (
        <Text size="sm" color="textSecondary">
          {t('Type the steps from your phone or watch for the day.')}
        </Text>
      )}
      {summary.stepsOverlap > 0 ? (
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <Icon name="info" size={icon.sm} tone="textSecondary" />
          <Text size="xs" color="textSecondary" style={{ flex: 1 }}>
            {t('About {n} of these steps are already in the walks or runs below, so they are not counted twice.', { n: groupNumber(summary.stepsOverlap) })}
          </Text>
        </View>
      ) : null}
    </Card>
  );
}
