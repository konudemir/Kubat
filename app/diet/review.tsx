import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, ZoomIn } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { Switch, View } from 'react-native';

import { AnimatedNumber, Button, CalendarSheet, Card, Chip, ChipRow, Input, Label, ListItem, Odometer, Screen, SkeletonList, Text } from '@/components';
import { logMeal, saveSavedMeal, toMealItem, updateMeal } from '@/features/diet/api/mutations';
import { useEntries, useEntryItems } from '@/features/diet/api/queries';
import { MealItemsEditor } from '@/features/diet/components/MealItemsEditor';
import { useDietDay } from '@/features/diet/state/day';
import { fromDraftItem, useMealDraft } from '@/features/diet/state/draft';
import { sumMacros } from '@/features/diet/logic/totals';
import { haptic } from '@/lib/haptics';
import { MEAL_SLOTS, SLOT_LABEL, type MealSlot } from '@/features/diet/types';
import { confirm } from '@/lib/confirm';
import { formatDayLabel } from '@/lib/dates';
import { toast } from '@/lib/toast';
import { radius, spacing, useTheme } from '@/theme';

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
  const reduce = useReducedMotion();
  const [saved, setSaved] = useState(false);
  const fly = useSharedValue(0);
  const flyStyle = useAnimatedStyle(() => ({
    opacity: 1 - fly.value,
    transform: [{ translateY: fly.value * 420 }, { scale: 1 - fly.value * 0.65 }],
  }));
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
    if (saved) return;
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
    // Save button morphs into a check, the meal card shrinks and flies down into its slot.
    setSaved(true);
    haptic.success();
    fly.value = withTiming(1, { duration: reduce ? 120 : 520, easing: Easing.in(Easing.cubic) });
    setTimeout(
      () => {
        draft.reset(draft.date, draft.slot);
        // Return to wherever logging started (Diet, Today, quick-add, a calendar day):
        // edit = review only; new meal = add + review.
        if (editing) router.back();
        else if (router.canDismiss()) router.dismiss(2);
        else router.replace('/diet');
      },
      reduce ? 150 : 620,
    );
  };

  return (
    <>
      <Stack.Screen options={{ title: draft.entryId ? 'Edit meal' : 'Review meal' }} />
      <Screen
        footer={
          <View style={{ padding: spacing.lg, backgroundColor: c.surface, borderTopWidth: 1, borderTopColor: c.border }}>
            {saved ? (
              <View style={{ alignItems: 'center' }}>
                <Animated.View entering={ZoomIn.springify().damping(10)} style={{ width: 56, height: 56, borderRadius: radius.pill, backgroundColor: c.success, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="checkmark" size={30} color={c.onAccent} />
                </Animated.View>
              </View>
            ) : (
              <Button title={draft.entryId ? 'Save changes' : 'Save meal'} icon="checkmark" large onPress={submit} />
            )}
          </View>
        }>
        <Animated.View style={flyStyle}>
          <MealTotal items={draft.items.map(fromDraftItem)} slot={SLOT_LABEL[draft.slot]} />
        </Animated.View>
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
        <MealItemsEditor items={draft.items} onChange={(items) => draft.set({ items })} stagger={fresh === '1'} />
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

/** Meal total card: kcal rolls like an odometer, macros count up. This card "flies" into the slot on save. */
function MealTotal({ items, slot }: { items: { calories: number; protein_g: number; carbs_g: number; fat_g: number }[]; slot: string }) {
  const t = sumMacros(items);
  return (
    <Card tone="accent" style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Label>Total · {slot}</Label>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing.xs }}>
        <Odometer value={String(Math.round(t.calories))} size={36} />
        <Text color="textSecondary" style={{ marginBottom: 6 }}>
          kcal
        </Text>
      </View>
      <View style={{ flexDirection: 'row', gap: spacing.lg }}>
        <AnimatedNumber value={t.protein_g} weight="bold" color="protein" format={(n) => `P ${Math.round(n)} g`} />
        <AnimatedNumber value={t.carbs_g} weight="bold" color="carbs" format={(n) => `C ${Math.round(n)} g`} />
        <AnimatedNumber value={t.fat_g} weight="bold" color="fat" format={(n) => `F ${Math.round(n)} g`} />
      </View>
    </Card>
  );
}
