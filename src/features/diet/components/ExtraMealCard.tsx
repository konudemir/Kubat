import { View } from 'react-native';

import { Card, IconButton, Input, Label } from '@/components';
import { spacing } from '@/theme';
import type { DraftMeal } from '../state/draft';
import { MealItemsEditor } from './MealItemsEditor';
import { SaveAsMealCheck } from './SaveAsMealCheck';
import { t } from '@/lib/i18n';

/** Another meal from the same AI answer: its own name, items and "Save as regular meal". */
export function ExtraMealCard({ meal, index, onChange, onRemove }: { meal: DraftMeal; index: number; onChange: (m: DraftMeal) => void; onRemove: () => void }) {
  return (
    <Card style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <Label style={{ flex: 1 }}>{t('Meal {n}', { n: index })}</Label>
        <IconButton icon="trash" color="textSecondary" label={t('Remove this meal')} onPress={onRemove} />
      </View>
      <Input label={t('Meal name')} value={meal.title} onChangeText={(tv) => onChange({ ...meal, title: tv })} placeholder={t('e.g. Chicken rice bowl')} />
      <MealItemsEditor items={meal.items} onChange={(items) => onChange({ ...meal, items })} />
      <SaveAsMealCheck value={meal.saveAsMeal} onChange={(v) => onChange({ ...meal, saveAsMeal: v })} />
    </Card>
  );
}
