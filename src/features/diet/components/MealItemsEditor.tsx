import { useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeInDown, LinearTransition, ZoomOut } from 'react-native-reanimated';

import { Button, Text } from '@/components';
import { spacing } from '@/theme';
import { useFoods } from '../api/queries';
import { findSaved, foodToItem } from '../logic/ingredients';
import { sumMacros } from '../logic/totals';
import { emptyDraftItem, fromDraftItem, toDraftItem, type DraftItem } from '../state/draft';
import { IngredientCard } from './IngredientCard';
import { IngredientPickerSheet } from './IngredientPickerSheet';
import { t } from '@/lib/i18n';
import { useSettings } from '@/lib/settings';
import { trimNumber } from '@/lib/units';
import { isCreatineItem } from '@/features/creatine/logic';

/**
 * Editable list of a meal's ingredients (review screen, saved meals). Each amount has
 * +/− and a unit switch (numbers follow); add from My ingredients or a new one by hand.
 * `stagger`: items pop in one by one (fresh AI parse).
 */
export function MealItemsEditor({ items, onChange, stagger }: { items: DraftItem[]; onChange: (items: DraftItem[]) => void; stagger?: boolean }) {
  const foods = useFoods();
  const [picker, setPicker] = useState(false);
  const replace = (next: DraftItem) => onChange(items.map((i) => (i.key === next.key ? next : i)));
  const total = sumMacros(items.map(fromDraftItem));
  const saved = foods.data ?? [];
  const creatineDose = useSettings((s) => s.creatine.doseG);
  const hasCreatine = items.some((i) => isCreatineItem(i.name));
  const addCreatine = () => {
    const keep = items.filter((i) => i.name.trim() || Number(i.calories) > 0);
    const amount = `${trimNumber(creatineDose ?? 5, 1)} g`;
    onChange([...keep, toDraftItem({ name: t('Creatine'), amount, calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 })]);
  };
  return (
    <View style={{ gap: spacing.md }}>
      {items.map((it, i) => (
        <Animated.View
          key={it.key}
          entering={FadeInDown.delay(stagger ? 120 + i * 110 : 0).springify().damping(13).mass(0.8)}
          exiting={ZoomOut.duration(180)}
          layout={LinearTransition.springify().damping(18)}>
          <IngredientCard item={it} saved={!!it.name.trim() && !!findSaved(saved, it.name)} onItem={replace} onDelete={() => onChange(items.filter((x) => x.key !== it.key))} />
        </Animated.View>
      ))}
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <View style={{ flex: 1 }}>
          <Button title={t('My ingredients')} icon="bookmark" variant="secondary" onPress={() => setPicker(true)} />
        </View>
        <View style={{ flex: 1 }}>
          <Button title={t('New ingredient')} icon="plus" variant="secondary" onPress={() => onChange([...items, emptyDraftItem()])} />
        </View>
      </View>
      {hasCreatine ? (
        <Text size="xs" color="textSecondary" style={{ paddingHorizontal: spacing.xs }}>
          {t('Logging this meal also marks creatine as taken that day.')}
        </Text>
      ) : (
        <Button title={t('Add creatine')} icon="pill" variant="ghost" small onPress={addCreatine} />
      )}
      <TotalsLine total={total} />
      <IngredientPickerSheet
        visible={picker}
        onClose={() => setPicker(false)}
        onPick={(f) => {
          setPicker(false);
          // An empty placeholder row (manual entry) is replaced by the picked ingredient.
          const keep = items.filter((i) => i.name.trim() || Number(i.calories) > 0);
          onChange([...keep, toDraftItem(foodToItem(f))]);
        }}
      />
    </View>
  );
}

export function TotalsLine({ total }: { total: { calories: number; protein_g: number; carbs_g: number; fat_g: number } }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: spacing.xs }}>
      <Text weight="bold" color="calories">
        {Math.round(total.calories)} kcal
      </Text>
      <Text color="protein" weight="semibold">
        {t('P')} {Math.round(total.protein_g)}g
      </Text>
      <Text color="carbs" weight="semibold">
        {t('C')} {Math.round(total.carbs_g)}g
      </Text>
      <Text color="fat" weight="semibold">
        {t('F')} {Math.round(total.fat_g)}g
      </Text>
    </View>
  );
}
