import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Chip, ChipRow, IconButton, Input, Label, Screen, Text } from '@/components';
import { deleteSavedMeal, logSavedMeal, saveSavedMeal, setSavedMealFavorite, toMealItem } from '@/features/diet/api/mutations';
import { useSavedMealItems, useSavedMeals } from '@/features/diet/api/queries';
import { MealItemsEditor } from '@/features/diet/components/MealItemsEditor';
import { MultiplierPicker } from '@/features/diet/components/MultiplierPicker';
import { useDietDay } from '@/features/diet/state/day';
import { emptyDraftItem, fromDraftItem, toDraftItem, type DraftItem } from '@/features/diet/state/draft';
import { MEAL_SLOTS, slotLabel, slotForTime, type MealSlot } from '@/features/diet/types';
import { confirm } from '@/lib/confirm';
import { formatDayLabel } from '@/lib/dates';
import { toast } from '@/lib/toast';
import { spacing } from '@/theme';
import { t } from '@/lib/i18n';
import { trimNumber } from '@/lib/units';

/** Build / edit a saved meal and log it with a portion multiplier. */
export default function SavedMealScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';
  const meals = useSavedMeals();
  const allItems = useSavedMealItems();
  const meal = meals.data?.find((m) => m.id === id);
  const oldItems = (allItems.data ?? []).filter((i) => i.saved_meal_id === id);
  const day = useDietDay((s) => s.day);
  const [name, setName] = useState('');
  const [items, setItems] = useState<DraftItem[]>(isNew ? [emptyDraftItem()] : []);
  const [loaded, setLoaded] = useState(isNew);
  const [mult, setMult] = useState(1);
  const [slot, setSlot] = useState<MealSlot>(slotForTime());

  useEffect(() => {
    if (loaded || !meal || allItems.isLoading) return;
    setName(meal.name);
    setItems(oldItems.map((i) => toDraftItem(toMealItem(i))));
    setLoaded(true);
  }, [loaded, meal, allItems.isLoading, oldItems]);

  const persist = () => {
    const list = items.map(fromDraftItem);
    if (!name.trim()) {
      toast.error(t('Give the meal a name'));
      return null;
    }
    return saveSavedMeal({ ...(meal ?? {}), name }, list, oldItems);
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: isNew ? t('New saved meal') : t('Saved meal'),
          headerRight: () =>
            meal ? (
              <View style={{ flexDirection: 'row' }}>
                <IconButton icon={meal.is_favorite ? 'star' : 'star'} color="warning" onPress={() => setSavedMealFavorite(meal, !meal.is_favorite)} />
                <IconButton
                  icon="trash"
                  color="danger"
                  onPress={async () => {
                    if (await confirm(t('Delete saved meal?'), meal.name, t('Delete'))) {
                      deleteSavedMeal(meal, allItems.data ?? []);
                      router.back();
                    }
                  }}
                />
              </View>
            ) : null,
        }}
      />
      <Screen>
        {!loaded ? (
          <Text color="textSecondary">{t('Loading…')}</Text>
        ) : (
          <>
            <Input label={t('Name')} value={name} onChangeText={setName} placeholder={t('e.g. Protein oats')} />
            <Label>{t('Items')}</Label>
            <MealItemsEditor items={items} onChange={setItems} />
            <Button
              title={t('Save meal')}
              icon="save"
              variant="secondary"
              onPress={() => {
                if (persist()) {
                  toast.success(t('Saved'));
                  if (isNew) router.back();
                }
              }}
            />
            {!isNew && meal ? (
              <Card style={{ gap: spacing.md }}>
                <Label>{t('Log to {day}', { day: formatDayLabel(day) })}</Label>
                <ChipRow>
                  {MEAL_SLOTS.map((s) => (
                    <Chip key={s} label={slotLabel(s)} selected={slot === s} onPress={() => setSlot(s)} />
                  ))}
                </ChipRow>
                <MultiplierPicker value={mult} onChange={setMult} />
                <Button
                  title={t('Log {mult}×', { mult: trimNumber(mult, 2) })}
                  large
                  onPress={() => {
                    logSavedMeal(meal, allItems.data ?? [], mult, day, slot);
                    toast.success(t('Logged {name}', { name: meal.name }));
                    router.back();
                  }}
                />
              </Card>
            ) : null}
          </>
        )}
      </Screen>
    </>
  );
}
