import { useState } from 'react';
import { View } from 'react-native';

import { Button, Label, Num, Sheet } from '@/components';
import { groupNumber, trimNumber } from '@/lib/units';
import { spacing } from '@/theme';
import type { Macros } from '../types';
import { MultiplierPicker } from './MultiplierPicker';
import { t } from '@/lib/i18n';

/**
 * Pick servings and log. Macros update live as the portion changes.
 * Re-mount (key) per item so the portion starts at 1×.
 */
export function PortionSheet({
  title,
  subtitle,
  base,
  onClose,
  onLog,
  onAdjust,
}: {
  title: string;
  subtitle?: string;
  base: Macros | null;
  onClose: () => void;
  onLog: (servings: number) => void;
  /** Open the ingredients with this portion on the review screen before logging. */
  onAdjust?: (servings: number) => void;
}) {
  const [mult, setMult] = useState(1);
  const m = (n: number | null | undefined) => (n ?? 0) * mult;
  return (
    <Sheet visible={!!base} onClose={onClose} title={title} subtitle={subtitle}>
      {base ? (
        <>
          <View style={{ flexDirection: 'row', gap: spacing.lg }}>
            <View style={{ flex: 1.4 }}>
              <Label>{t('Calories')}</Label>
              <Num value={groupNumber(m(base.calories))} unit="kcal" size="xl" />
            </View>
            <Macro label={t('Protein')} value={m(base.protein_g)} />
            <Macro label={t('Carbs')} value={m(base.carbs_g)} />
            <Macro label={t('Fat')} value={m(base.fat_g)} />
          </View>
          <MultiplierPicker value={mult} onChange={setMult} />
          <Button title={mult === 1 ? t('Log') : t('Log {mult}×', { mult: trimNumber(mult, 2) })} large onPress={() => onLog(mult)} />
          {onAdjust ? <Button title={t('Adjust ingredients first')} icon="pencil" variant="secondary" onPress={() => onAdjust(mult)} /> : null}
        </>
      ) : null}
    </Sheet>
  );
}

function Macro({ label, value }: { label: string; value: number }) {
  return (
    <View style={{ flex: 1 }}>
      <Label>{label}</Label>
      <Num value={String(Math.round(value))} unit="g" size="lg" />
    </View>
  );
}
