import { useState } from 'react';
import { View } from 'react-native';

import { Button, Input, Sheet, Text } from '@/components';
import { parseDecimal } from '@/lib/units';
import { spacing } from '@/theme';
import type { MealItem } from '../types';
import { t } from '@/lib/i18n';

/** Quick add: just calories (and optionally macros), no food needed. */
export function QuickMacrosSheet({ visible, onClose, onAdd }: { visible: boolean; onClose: () => void; onAdd: (item: MealItem) => void }) {
  const [name, setName] = useState('');
  const [kcal, setKcal] = useState('');
  const [p, setP] = useState('');
  const [cb, setCb] = useState('');
  const [f, setF] = useState('');
  const n = (s: string) => Math.max(0, parseDecimal(s) ?? 0);
  // Calories default to the macros' 4/4/9 sum when left empty.
  const macroKcal = n(p) * 4 + n(cb) * 4 + n(f) * 9;
  const calories = kcal.trim() ? n(kcal) : macroKcal;
  const valid = calories > 0;
  const reset = () => {
    setName('');
    setKcal('');
    setP('');
    setCb('');
    setF('');
  };
  return (
    <Sheet visible={visible} onClose={onClose} title={t('Quick add')} subtitle={t('Calories and macros, no food needed')}>
      <Input label={t('Calories')} value={kcal} onChangeText={setKcal} keyboardType="decimal-pad" suffix="kcal" placeholder={macroKcal ? String(Math.round(macroKcal)) : '0'} autoFocus />
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <View style={{ flex: 1 }}>
          <Input label={t('Protein')} value={p} onChangeText={setP} keyboardType="decimal-pad" suffix="g" placeholder="0" />
        </View>
        <View style={{ flex: 1 }}>
          <Input label={t('Carbs')} value={cb} onChangeText={setCb} keyboardType="decimal-pad" suffix="g" placeholder="0" />
        </View>
        <View style={{ flex: 1 }}>
          <Input label={t('Fat')} value={f} onChangeText={setF} keyboardType="decimal-pad" suffix="g" placeholder="0" />
        </View>
      </View>
      <Input label={t('Name (optional)')} value={name} onChangeText={setName} placeholder={t('Quick add')} />
      {!kcal.trim() && macroKcal > 0 ? (
        <Text size="xs" color="textSecondary">
          {t('Calories from macros: {kcal} kcal', { kcal: Math.round(macroKcal) })}
        </Text>
      ) : null}
      <Button
        title={t('Add')}
        large
        disabled={!valid}
        onPress={() => {
          onAdd({ name: name.trim() || t('Quick add'), amount: '', calories: Math.round(calories), protein_g: n(p), carbs_g: n(cb), fat_g: n(f) });
          reset();
        }}
      />
    </Sheet>
  );
}
