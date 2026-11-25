import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Chip, Input, Label, Text } from '@/components';
import { t } from '@/lib/i18n';
import { groupNumber, parseDecimal, trimNumber } from '@/lib/units';
import { spacing } from '@/theme';
import { itemFor, type ScannedFood } from '../logic/barcode';
import type { MealItem } from '../types';
import { TotalsLine } from './MealItemsEditor';

/** A scanned product: pick the amount (serving / 100 g / custom), see the numbers, add it to the meal. */
export function ScannedFoodCard({ food, onAdd, onRescan }: { food: ScannedFood; onAdd: (item: MealItem) => void; onRescan: () => void }) {
  const [amount, setAmount] = useState(trimNumber(food.servingG ?? 100, 1));
  const grams = parseDecimal(amount) ?? 0;
  const item = itemFor(food, grams);
  const presets = [...new Set([food.servingG, 100].filter((x): x is number => !!x))];
  return (
    <Card style={{ gap: spacing.md }}>
      <View>
        <Text size="lg" weight="semibold">
          {food.name}
        </Text>
        <Text size="sm" color="textSecondary">
          {[food.brand, t('{kcal} kcal per 100 {unit}', { kcal: groupNumber(food.per100.calories), unit: food.unit })].filter(Boolean).join(' · ')}
        </Text>
      </View>
      <Label>{t('How much?')}</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {presets.map((g) => (
          <Chip key={g} small label={g === food.servingG ? t('1 serving ({n} {unit})', { n: trimNumber(g, 1), unit: food.unit }) : `${trimNumber(g, 1)} ${food.unit}`} selected={grams === g} onPress={() => setAmount(trimNumber(g, 1))} />
        ))}
      </View>
      <Input value={amount} onChangeText={setAmount} keyboardType="decimal-pad" suffix={food.unit} selectTextOnFocus />
      <TotalsLine total={item} />
      <Button title={t('Add to meal')} icon="plus" large disabled={!(grams > 0)} onPress={() => onAdd(item)} />
      <Button title={t('Scan another')} variant="secondary" onPress={onRescan} />
    </Card>
  );
}
