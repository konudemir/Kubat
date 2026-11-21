import { useState } from 'react';
import { View } from 'react-native';

import { Chip, Input } from '@/components';
import { parseDecimal } from '@/lib/units';
import { spacing } from '@/theme';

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
        placeholder="Other amount, e.g. 0.75"
        value={custom}
        keyboardType="decimal-pad"
        onChangeText={(t) => {
          setCustom(t);
          const n = parseDecimal(t);
          if (n && n > 0) onChange(n);
        }}
        suffix="servings"
      />
    </View>
  );
}
