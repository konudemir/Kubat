import { useState } from 'react';
import { View } from 'react-native';

import { Chip, Input } from '@/components';
import { parseDecimal } from '@/lib/units';
import { spacing } from '@/theme';
import { t } from '@/lib/i18n';

const PRESETS = [0.5, 1, 1.5, 2, 3];

/** Servings: one-tap presets plus a custom amount. */
export function MultiplierPicker({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [custom, setCustom] = useState(PRESETS.includes(value) ? '' : String(value));
  return (
    <View style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' }}>
        {PRESETS.map((p) => (
          <Chip key={p} label={`${p}×`} selected={value === p && !custom} onPress={() => (setCustom(''), onChange(p))} />
        ))}
      </View>
      <Input
        placeholder={t('Other amount, e.g. 0.75')}
        value={custom}
        keyboardType="decimal-pad"
        onChangeText={(tv) => {
          setCustom(tv);
          const n = parseDecimal(tv);
          if (n && n > 0) onChange(n);
        }}
        suffix={t('servings')}
      />
    </View>
  );
}
