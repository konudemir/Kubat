import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Button, Card, EmptyState, ListItem, Sheet, SkeletonList, Text } from '@/components';
import type { FoodRow, MealEntryItemRow, MealEntryRow, SavedMealRow } from '@/lib/db-types';
import { formatDayLabel } from '@/lib/dates';
import { floatChip } from '@/lib/floatChip';
import { haptic } from '@/lib/haptics';
import { toast } from '@/lib/toast';
import { spacing, useTheme } from '@/theme';
import { copyMeal, logFood, logSavedMeal } from '../api/mutations';
import { recentRange, useEntries, useEntryItems, useFavoriteEntries, useFoods, useItemsForEntries, useSavedMealItems, useSavedMeals } from '../api/queries';
import { sumMacros } from '../logic/totals';
import type { MealSlot } from '../types';
import { MultiplierPicker } from './MultiplierPicker';

function kcalLine(items: { calories: number; protein_g: number; carbs_g: number; fat_g: number }[]) {
  const t = sumMacros(items);
  return `${Math.round(t.calories)} kcal · P ${Math.round(t.protein_g)} · C ${Math.round(t.carbs_g)} · F ${Math.round(t.fat_g)}`;
}

/** After a one-tap log: "+520 kcal" chip floats toward the ring, success haptic, back to where you came from. */
function done(day: string, what: string, kcal: number) {
  haptic.success();
  floatChip(`+${Math.round(kcal)} kcal`);
  toast.success(`Logged ${what} · ${formatDayLabel(day)}`);
  router.back();
}

const kcalOf = (items: { calories: number | string }[], mult = 1) => items.reduce((s, i) => s + Number(i.calories) * mult, 0);

/** Re-log one of the entries from the last 3 weeks (unique by title). */
export function RecentList({ day, slot }: { day: string; slot: MealSlot }) {
  const [start, end] = recentRange();
  const entries = useEntries(start, end);
  const items = useEntryItems(start, end);
  const unique = useMemo(() => {
    const seen = new Set<string>();
    return [...(entries.data ?? [])]
      .sort((a, b) => b.logged_at.localeCompare(a.logged_at))
      .filter((e) => {
        const k = e.title.trim().toLowerCase();
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      })
      .slice(0, 40);
  }, [entries.data]);
  if (entries.isLoading) return <SkeletonList />;
  if (!unique.length) return <EmptyState icon="time-outline" title="No recent meals" message="Meals you log show up here for one-tap re-logging." />;
  return <EntryList entries={unique} items={items.data ?? []} day={day} slot={slot} />;
}

export function FavoritesList({ day, slot }: { day: string; slot: MealSlot }) {
  const favs = useFavoriteEntries();
  const ids = (favs.data ?? []).map((e) => e.id);
  const items = useItemsForEntries(ids);
  if (favs.isLoading) return <SkeletonList />;
  if (!ids.length) return <EmptyState icon="star-outline" title="No favorites yet" message="Tap ⋮ on a logged meal and choose “Add to favorites”." />;
  return <EntryList entries={favs.data ?? []} items={items.data ?? []} day={day} slot={slot} />;
}

function EntryList({ entries, items, day, slot }: { entries: MealEntryRow[]; items: MealEntryItemRow[]; day: string; slot: MealSlot }) {
  const { c } = useTheme();
  return (
    <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
      {entries.map((e) => {
        const mine = items.filter((i) => i.meal_entry_id === e.id);
        return (
          <ListItem
            key={e.id}
            title={e.title || 'Meal'}
            subtitle={kcalLine(mine)}
            right={<Ionicons name="add-circle" size={26} color={c.accent} />}
            chevron={false}
            bounce
            onPress={() => {
              copyMeal(e, mine, day, slot);
              done(day, e.title || 'meal', kcalOf(mine));
            }}
          />
        );
      })}
    </Card>
  );
}

export function SavedMealsList({ day, slot }: { day: string; slot: MealSlot }) {
  const meals = useSavedMeals();
  const items = useSavedMealItems();
  const [picked, setPicked] = useState<SavedMealRow | null>(null);
  const [mult, setMult] = useState(1);
  if (meals.isLoading) return <SkeletonList />;
  if (!meals.data?.length)
    return <EmptyState icon="bookmark-outline" title="No saved meals" message="Save any logged meal, or build one." action="Build a meal" onAction={() => router.push('/diet/saved-meal/new')} />;
  const mine = (m: SavedMealRow) => (items.data ?? []).filter((i) => i.saved_meal_id === m.id);
  return (
    <>
      <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
        {meals.data.map((m) => (
          <ListItem key={m.id} bounce title={`${m.is_favorite ? '★ ' : ''}${m.name}`} subtitle={kcalLine(mine(m))} onPress={() => (setMult(1), setPicked(m))} />
        ))}
      </Card>
      <Sheet visible={!!picked} onClose={() => setPicked(null)} title={picked?.name}>
        {picked ? (
          <>
            <Text color="textSecondary">{kcalLine(mine(picked).map((i) => ({ ...i, calories: Number(i.calories) * mult, protein_g: Number(i.protein_g) * mult, carbs_g: Number(i.carbs_g) * mult, fat_g: Number(i.fat_g) * mult })))}</Text>
            <MultiplierPicker value={mult} onChange={setMult} />
            <Button
              title={`Log ${mult}×`}
              large
              onPress={() => {
                logSavedMeal(picked, items.data ?? [], mult, day, slot);
                setPicked(null);
                done(day, picked.name, kcalOf(mine(picked), mult));
              }}
            />
          </>
        ) : null}
      </Sheet>
    </>
  );
}

export function FoodsList({ day, slot }: { day: string; slot: MealSlot }) {
  const { c } = useTheme();
  const foods = useFoods();
  const [picked, setPicked] = useState<FoodRow | null>(null);
  const [mult, setMult] = useState(1);
  if (foods.isLoading) return <SkeletonList />;
  if (!foods.data?.length)
    return <EmptyState icon="nutrition-outline" title="No foods yet" message="Add foods you eat often with macros per serving." action="Add a food" onAction={() => router.push('/diet/foods')} />;
  return (
    <>
      <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
        {foods.data.map((f) => (
          <ListItem key={f.id} title={`${f.is_favorite ? '★ ' : ''}${f.name}`} subtitle={`${f.serving} · ${kcalLine([f])}`} onPress={() => (setMult(1), setPicked(f))} />
        ))}
      </Card>
      <Sheet visible={!!picked} onClose={() => setPicked(null)} title={picked?.name}>
        {picked ? (
          <View style={{ gap: spacing.md }}>
            <Text color="textSecondary">Servings of {picked.serving}</Text>
            <MultiplierPicker value={mult} onChange={setMult} />
            <Text style={{ color: c.textSecondary }}>{kcalLine([{ calories: picked.calories * mult, protein_g: picked.protein_g * mult, carbs_g: picked.carbs_g * mult, fat_g: picked.fat_g * mult }])}</Text>
            <Button
              title="Log"
              large
              onPress={() => {
                logFood(picked, mult, day, slot);
                setPicked(null);
                done(day, picked.name, Number(picked.calories) * mult);
              }}
            />
          </View>
        ) : null}
      </Sheet>
    </>
  );
}
