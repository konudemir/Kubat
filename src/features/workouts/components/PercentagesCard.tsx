import { useState } from 'react';
import { View } from 'react-native';

import { Card, Label, Segmented, Text } from '@/components';
import { t } from '@/lib/i18n';
import { trimNumber, weightToDisplay, type WeightUnit } from '@/lib/units';
import { spacing } from '@/theme';
import { percentTable, repMaxTable } from '../logic/percentages';

type Mode = 'pct' | 'reps';

/** Exercise → Progress: training weights from the best estimated 1RM (% table and rep maxes), rounded to loadable steps. */
export function PercentagesCard({ oneRmKg, unit }: { oneRmKg: number; unit: WeightUnit }) {
  const [mode, setMode] = useState<Mode>('pct');
  const oneRm = weightToDisplay(oneRmKg, unit);
  const step = unit === 'kg' ? 2.5 : 5;
  const w = (n: number) => `${trimNumber(n, 1)} ${unit}`;
  const rows =
    mode === 'pct'
      ? percentTable(oneRm, step).map((r) => ({ key: r.pct, left: `${r.pct}%`, mid: w(r.weight), right: r.pct === 100 ? t('1 rep') : t('~{n} reps', { n: r.reps }) }))
      : repMaxTable(oneRm, step).map((r) => ({ key: r.reps, left: r.reps === 1 ? t('1 rep') : t('{n} reps', { n: r.reps }), mid: w(r.weight), right: `${Math.round((r.weight / oneRm) * 100)}%` }));
  return (
    <Card style={{ gap: spacing.sm }}>
      <Label>{t('Training weights')}</Label>
      <Segmented<Mode>
        small
        value={mode}
        onChange={setMode}
        options={[
          { value: 'pct', label: t('% of 1RM') },
          { value: 'reps', label: t('Rep maxes') },
        ]}
      />
      {rows.map((r) => (
        <View key={r.key} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 2 }}>
          <Text color="textSecondary" style={{ flex: 1 }}>
            {r.left}
          </Text>
          <Text weight="semibold" style={{ flex: 1, textAlign: 'center' }}>
            {r.mid}
          </Text>
          <Text size="sm" color="textSecondary" style={{ flex: 1, textAlign: 'right' }}>
            {r.right}
          </Text>
        </View>
      ))}
      <Text size="xs" color="textMuted">
        {t('From your estimated 1RM of {weight}, rounded to {step} {unit}. Rough guide; real reps vary.', { weight: w(oneRm), step: trimNumber(step, 1), unit })}
      </Text>
    </Card>
  );
}
