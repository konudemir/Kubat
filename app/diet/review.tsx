import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Button, CalendarSheet, Card, Chip, ChipRow, Input, Label, ListItem, Num, Odometer, Screen, SectionHeader, SkeletonList, Text } from '@/components';
import { logMeal, saveSavedMeal, toMealItem, updateMeal } from '@/features/diet/api/mutations';
import { useEntries, useEntryItems } from '@/features/diet/api/queries';
import { MealItemsEditor } from '@/features/diet/components/MealItemsEditor';
import { ExtraMealCard } from '@/features/diet/components/ExtraMealCard';
import { SaveAsMealCheck } from '@/features/diet/components/SaveAsMealCheck';
import { useSavedMealItems, useSavedMeals } from '@/features/diet/api/queries';
import { useDietDay } from '@/features/diet/state/day';
import { fromDraftItem, useMealDraft } from '@/features/diet/state/draft';
import { sumMacros } from '@/features/diet/logic/totals';
import { haptic } from '@/lib/haptics';
import { MEAL_SLOTS, SLOT_LABEL, type MealSlot } from '@/features/diet/types';
import { confirm } from '@/lib/confirm';
import { formatDayLabel } from '@/lib/dates';
import { toast } from '@/lib/toast';
import { spacing, useTheme } from '@/theme';
import { groupNumber } from '@/lib/units';

/**
 * Review / edit a meal before saving. Two modes:
 * - new meal from the draft store (after AI parse or manual entry)
 * - ?entryId=... edit an existing logged entry (loads it into the draft)
 */
export default function ReviewMeal() {
  const { c } = useTheme();
  const { entryId, date: dateParam, fresh } = useLocalSearchParams<{ entryId?: string; date?: string; fresh?: string }>();
  const draft = useMealDraft();
  const dietDay = useDietDay((s) => s.day);
  const day = entryId ? dateParam || dietDay : draft.date || dietDay;
  const [saved, setSaved] = useState(false);
  const entries = useEntries(day);
  const items = useEntryItems(day);
  const entry = entryId ? entries.data?.find((e) => e.id === entryId) : undefined;
  const entryItems = (items.data ?? []).filter((i) => i.meal_entry_id === entryId);
  const [loaded, setLoaded] = useState(!entryId);
  const [pickDate, setPickDate] = useState(false);
  const savedMeals = useSavedMeals();
  const savedItems = useSavedMealItems();
  /** Save as a regular meal; a saved meal with the same name is updated instead of duplicated. */
  const saveRegularMeal = (name: string, list: ReturnType<typeof fromDraftItem>[]) => {
    const same = savedMeals.data?.find((m) => m.name.trim().toLowerCase() === name.trim().toLowerCase());
    saveSavedMeal(same ? { ...same, name } : { name }, list, same ? (savedItems.data ?? []) : []);
  };

  useEffect(() => {
    if (!entryId || loaded || !entry || items.isLoading) return;
    draft.reset(entry.date, entry.slot as MealSlot);
    draft.set({ title: entry.title, note: entry.note ?? '', entryId: entry.id });
    draft.loadItems(entryItems.map(toMealItem));
    setLoaded(true);
  }, [entryId, loaded, entry, items.isLoading, entryItems, draft]);

  if (!loaded) return <Screen>{entries.isLoading ? <SkeletonList /> : <Text color="textSecondary">Meal not found.</Text>}</Screen>;

  const submit = () => {
    if (saved) return;
    const clean = (items: typeof draft.items) => items.map(fromDraftItem).filter((i) => i.name.trim() || i.calories > 0);
    const list = clean(draft.items);
    const extras = draft.extraMeals.map((m) => ({ ...m, list: clean(m.items) })).filter((m) => m.list.length);
    if (!list.length && !extras.length) return toast.error('Add at least one item');
    const source = draft.pasted ? 'ai' : 'manual';
    let savedCount = 0;
    if (draft.entryId && entry) {
      updateMeal(entry, { title: draft.title.trim() || entry.title, note: draft.note.trim() || null, slot: draft.slot, date: draft.date }, list, entryItems);
      toast.success('Meal updated');
    } else {
      if (list.length) logMeal({ date: draft.date, slot: draft.slot, title: draft.title, note: draft.note, items: list, source });
      for (const m of extras) logMeal({ date: draft.date, slot: draft.slot, title: m.title, items: m.list, source });
      const n = (list.length ? 1 : 0) + extras.length;
      toast.success(n > 1 ? `Logged ${n} meals to ${SLOT_LABEL[draft.slot]}` : `Logged to ${SLOT_LABEL[draft.slot]}`);
    }
    if (draft.saveAsMeal && list.length) {
      saveRegularMeal(draft.title.trim() || list.map((i) => i.name).slice(0, 3).join(', '), list);
      savedCount++;
    }
    for (const m of extras) {
      if (!m.saveAsMeal) continue;
      saveRegularMeal(m.title.trim() || m.list.map((i) => i.name).slice(0, 3).join(', '), m.list);
      savedCount++;
    }
    if (savedCount) toast.info(savedCount > 1 ? `${savedCount} meals added to Saved meals` : 'Added to Saved meals');
    const editing = !!draft.entryId;
    setSaved(true);
    haptic.success();
    draft.reset(draft.date, draft.slot);
    // Return to wherever logging started (Diet, Today, quick-add, a calendar day):
    // edit = review only; new meal = add + review. The new row highlights in its meal.
    if (editing) router.back();
    else if (router.canDismiss()) router.dismiss(2);
    else router.replace('/diet');
  };

  return (
    <>
      <Stack.Screen options={{ title: draft.entryId ? 'Edit meal' : 'Review meal' }} />
      <Screen
        footer={
          <View style={{ padding: spacing.lg, backgroundColor: c.bg }}>
            <Button title={draft.entryId ? 'Save changes' : 'Save meal'} icon="check" large onPress={submit} disabled={saved} />
          </View>
        }>
        <MealTotal
          items={[...draft.items, ...draft.extraMeals.flatMap((m) => m.items)].map(fromDraftItem)}
          slot={draft.extraMeals.length ? `${draft.extraMeals.length + 1} meals · ${SLOT_LABEL[draft.slot]}` : SLOT_LABEL[draft.slot]}
        />
        <Input label="Meal name" value={draft.title} onChangeText={(t) => draft.set({ title: t })} placeholder="e.g. Chicken rice bowl" />
        <ChipRow>
          {MEAL_SLOTS.map((s) => (
            <Chip key={s} label={SLOT_LABEL[s]} selected={draft.slot === s} onPress={() => draft.set({ slot: s })} />
          ))}
        </ChipRow>
        <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
          <ListItem icon="calendar" title="Date" value={formatDayLabel(draft.date)} onPress={() => setPickDate(true)} />
        </Card>
        <SectionHeader title="Items" />
        <MealItemsEditor items={draft.items} onChange={(items) => draft.set({ items })} stagger={fresh === '1'} />
        <Input label="Note" value={draft.note} onChangeText={(t) => draft.set({ note: t })} placeholder="Optional" />
        {!draft.entryId ? <SaveAsMealCheck value={draft.saveAsMeal} onChange={(v) => draft.set({ saveAsMeal: v })} /> : null}
        {!draft.entryId
          ? draft.extraMeals.map((m, i) => (
              <ExtraMealCard
                key={m.key}
                meal={m}
                index={i + 2}
                onChange={(next) => draft.set({ extraMeals: draft.extraMeals.map((x) => (x.key === m.key ? next : x)) })}
                onRemove={() => draft.set({ extraMeals: draft.extraMeals.filter((x) => x.key !== m.key) })}
              />
            ))
          : null}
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

/** Meal total: kcal rolls like an odometer (the one animated number here), macros below. */
function MealTotal({ items, slot }: { items: { calories: number; protein_g: number; carbs_g: number; fat_g: number }[]; slot: string }) {
  const t = sumMacros(items);
  return (
    <Card style={{ gap: spacing.md }}>
      <View>
        <Label>Total · {slot}</Label>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing.xs }}>
          <Odometer value={groupNumber(t.calories)} size="display" />
          <Text size="lg" weight="medium" color="textSecondary" style={{ paddingBottom: spacing.xs }}>
            kcal
          </Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: spacing.lg }}>
        <MacroCol label="Protein" value={t.protein_g} />
        <MacroCol label="Carbs" value={t.carbs_g} />
        <MacroCol label="Fat" value={t.fat_g} />
      </View>
    </Card>
  );
}

function MacroCol({ label, value }: { label: string; value: number }) {
  return (
    <View style={{ flex: 1 }}>
      <Label>{label}</Label>
      <Num value={String(Math.round(value))} unit="g" size="lg" />
    </View>
  );
}
