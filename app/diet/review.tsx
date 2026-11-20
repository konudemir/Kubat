import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Switch, View } from 'react-native';

import { Button, CalendarSheet, Card, Chip, ChipRow, Input, Label, ListItem, Screen, SkeletonList, Text } from '@/components';
import { logMeal, saveSavedMeal, toMealItem, updateMeal } from '@/features/diet/api/mutations';
import { useEntries, useEntryItems } from '@/features/diet/api/queries';
import { MealItemsEditor } from '@/features/diet/components/MealItemsEditor';
import { useDietDay } from '@/features/diet/state/day';
import { fromDraftItem, useMealDraft } from '@/features/diet/state/draft';
import { MEAL_SLOTS, SLOT_LABEL, type MealSlot } from '@/features/diet/types';
import { confirm } from '@/lib/confirm';
import { formatDayLabel } from '@/lib/dates';
import { toast } from '@/lib/toast';
import { spacing, useTheme } from '@/theme';

/**
 * Review / edit a meal before saving. Two modes:
 * - new meal from the draft store (after AI parse or manual entry)
 * - ?entryId=... edit an existing logged entry (loads it into the draft)
 */
export default function ReviewMeal() {
  const { c } = useTheme();
  const { entryId } = useLocalSearchParams<{ entryId?: string }>();
  const draft = useMealDraft();
  const dietDay = useDietDay((s) => s.day);
  const day = entryId ? dietDay : draft.date || dietDay;
  const entries = useEntries(day);
  const items = useEntryItems(day);
  const entry = entryId ? entries.data?.find((e) => e.id === entryId) : undefined;
  const entryItems = (items.data ?? []).filter((i) => i.meal_entry_id === entryId);
  const [loaded, setLoaded] = useState(!entryId);
  const [pickDate, setPickDate] = useState(false);

  useEffect(() => {
    if (!entryId || loaded || !entry || items.isLoading) return;
    draft.reset(entry.date, entry.slot as MealSlot);
    draft.set({ title: entry.title, note: entry.note ?? '', entryId: entry.id });
    draft.loadItems(entryItems.map(toMealItem));
    setLoaded(true);
  }, [entryId, loaded, entry, items.isLoading, entryItems, draft]);

  if (!loaded) return <Screen>{entries.isLoading ? <SkeletonList /> : <Text color="textSecondary">Meal not found.</Text>}</Screen>;

  const submit = () => {
    const list = draft.items.map(fromDraftItem).filter((i) => i.name.trim() || i.calories > 0);
    if (!list.length) return toast.error('Add at least one item');
    if (draft.entryId && entry) {
      updateMeal(entry, { title: draft.title.trim() || entry.title, note: draft.note.trim() || null, slot: draft.slot, date: draft.date }, list, entryItems);
      toast.success('Meal updated');
    } else {
      logMeal({ date: draft.date, slot: draft.slot, title: draft.title, note: draft.note, items: list, source: draft.pasted ? 'ai' : 'manual' });
      toast.success(`Logged to ${SLOT_LABEL[draft.slot]}`);
    }
    if (draft.saveAsMeal) saveSavedMeal({ name: draft.title.trim() || 'Saved meal' }, list);
    const editing = !!draft.entryId;
    draft.reset(draft.date, draft.slot);
    // Return to wherever logging started (Diet, Today, quick-add, a calendar day):
    // edit = review only; new meal = add + review.
    if (editing) router.back();
    else if (router.canDismiss()) router.dismiss(2);
    else router.replace('/diet');
  };

  return (
    <>
      <Stack.Screen options={{ title: draft.entryId ? 'Edit meal' : 'Review meal' }} />
      <Screen
        footer={
          <View style={{ padding: spacing.lg, backgroundColor: c.surface, borderTopWidth: 1, borderTopColor: c.border }}>
            <Button title={draft.entryId ? 'Save changes' : 'Save meal'} icon="checkmark" large onPress={submit} />
          </View>
        }>
        <Input label="Meal name" value={draft.title} onChangeText={(t) => draft.set({ title: t })} placeholder="e.g. Chicken rice bowl" />
        <ChipRow>
          {MEAL_SLOTS.map((s) => (
            <Chip key={s} label={SLOT_LABEL[s]} selected={draft.slot === s} onPress={() => draft.set({ slot: s })} />
          ))}
        </ChipRow>
        <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
          <ListItem icon="calendar-outline" title="Date" value={formatDayLabel(draft.date)} onPress={() => setPickDate(true)} />
        </Card>
        <Label>Items</Label>
        <MealItemsEditor items={draft.items} onChange={(items) => draft.set({ items })} />
        <Input label="Note" value={draft.note} onChangeText={(t) => draft.set({ note: t })} placeholder="Optional" />
        {!draft.entryId ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text>Also save as a reusable meal</Text>
            <Switch value={draft.saveAsMeal} onValueChange={(v) => draft.set({ saveAsMeal: v })} trackColor={{ true: c.accent, false: c.border }} thumbColor={c.white} />
          </View>
        ) : null}
        {draft.entryId ? (
          <Button
            title="Discard changes"
            variant="ghost"
            onPress={async () => {
              if (await confirm('Discard changes?', '', 'Discard')) {
                draft.reset(draft.date, draft.slot);
                router.back();
              }
            }}
          />
        ) : null}
      </Screen>
      <CalendarSheet visible={pickDate} value={draft.date} onSelect={(d) => draft.set({ date: d })} onClose={() => setPickDate(false)} />
    </>
  );
}
