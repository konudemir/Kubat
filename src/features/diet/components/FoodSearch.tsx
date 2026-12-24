import { useMemo, useState } from 'react';
import { TextInput, View } from 'react-native';

import { Card, EmptyState, Icon, IconButton, Rows, SectionHeader, SkeletonRows, Text, useFontStyle } from '@/components';
import type { FoodRow, MealEntryItemRow, MealEntryRow, SavedMealItemRow, SavedMealRow } from '@/lib/db-types';
import { formatDayLabel } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { toast } from '@/lib/toast';
import { groupNumber } from '@/lib/units';
import { control, font, icon, motion, radius, spacing, useTheme } from '@/theme';
import { copyMeal, logFood, logSavedMeal, toMealItem } from '../api/mutations';
import { recentRange, useEntries, useEntryItems, useFavoriteEntries, useFoods, useItemsForEntries, useSavedMealItems, useSavedMeals } from '../api/queries';
import { frequentOf, groupEntries, recentOf, searchCandidates, type Candidate } from '../logic/search';
import { foodToItem } from '../logic/ingredients';
import { scaleAmount, scaleMacros, sumMacros } from '../logic/totals';
import { startDraftFrom } from '../state/draft';
import type { Macros, MealItem, MealSlot } from '../types';
import { PortionSheet } from './PortionSheet';
import { t, tk } from '@/lib/i18n';
import { router } from '@/lib/nav';
import { Pressable } from '@/components/Pressable';

type Ref = { entry: MealEntryRow; items: MealEntryItemRow[] } | { food: FoodRow } | { meal: SavedMealRow; items: SavedMealItemRow[] };

const macrosOf = (items: { calories: number | string; protein_g: number | string; carbs_g: number | string; fat_g: number | string }[]): Macros =>
  sumMacros(items.map((i) => ({ calories: Number(i.calories), protein_g: Number(i.protein_g), carbs_g: Number(i.carbs_g), fat_g: Number(i.fat_g) })));

/** The candidate's ingredients at a portion (saved meals and ingredients scale; a logged meal as it was). */
function itemsOf(r: Ref, mult = 1): MealItem[] {
  const scale = (i: MealItem) => (mult === 1 ? i : { ...scaleMacros(i, mult), amount: scaleAmount(i.amount, mult) });
  if ('entry' in r) return r.items.map(toMealItem);
  if ('food' in r) return [scale(foodToItem(r.food))];
  return r.items.map((i) => scale(toMealItem(i)));
}

/** After a log: success haptic + toast, then back to where logging started. */
function done(day: string, what: string) {
  haptic.success();
  toast.success(t('Logged {name}', { name: `${what} · ${formatDayLabel(day)}` }));
  router.back();
}

/**
 * Search-first logging (MacroFactor-like): one search field over recent
 * meals, my foods and saved meals. Empty query shows Recent and Frequent.
 * Recent meals re-log in one tap; foods and saved meals open a servings sheet.
 */
export function FoodSearch({ day, slot }: { day: string; slot: MealSlot }) {
  const { c } = useTheme();
  const ff = useFontStyle('regular');
  const [q, setQ] = useState('');
  const [portion, setPortion] = useState<Candidate<Ref> | null>(null);
  const [start, end] = recentRange();
  const entries = useEntries(start, end);
  const entryItems = useEntryItems(start, end);
  const foods = useFoods();
  const meals = useSavedMeals();
  const mealItems = useSavedMealItems();
  const favEntries = useFavoriteEntries();
  const favIds = useMemo(() => (favEntries.data ?? []).map((e) => e.id), [favEntries.data]);
  const favItems = useItemsForEntries(favIds);

  const candidates = useMemo<Candidate<Ref>[]>(() => {
    const items = entryItems.data ?? [];
    const out: Candidate<Ref>[] = groupEntries(entries.data ?? []).map(({ entry, count }) => {
      const mine = items.filter((i) => i.meal_entry_id === entry.id);
      return { key: `e:${entry.id}`, kind: 'entry', name: entry.title || t('Meal'), kcal: macrosOf(mine).calories, count, last: entry.logged_at, favorite: entry.is_favorite, ref: { entry, items: mine } };
    });
    // Starred meals older than the recent window stay findable.
    const seen = new Set(out.map((x) => x.name.trim().toLowerCase()));
    for (const e of favEntries.data ?? []) {
      if (seen.has((e.title || t('Meal')).trim().toLowerCase())) continue;
      const mine = (favItems.data ?? []).filter((i) => i.meal_entry_id === e.id);
      out.push({ key: `e:${e.id}`, kind: 'entry', name: e.title || t('Meal'), kcal: macrosOf(mine).calories, count: 1, last: e.logged_at, favorite: true, ref: { entry: e, items: mine } });
    }
    for (const f of foods.data ?? []) out.push({ key: `f:${f.id}`, kind: 'food', name: f.name, kcal: Number(f.calories), count: 0, last: f.last_used_at ?? '', favorite: f.is_favorite, ref: { food: f } });
    for (const m of meals.data ?? []) {
      const mine = (mealItems.data ?? []).filter((i) => i.saved_meal_id === m.id);
      out.push({ key: `m:${m.id}`, kind: 'saved', name: m.name, kcal: macrosOf(mine).calories, count: 0, last: '', favorite: m.is_favorite, ref: { meal: m, items: mine } });
    }
    return out;
  }, [entries.data, entryItems.data, foods.data, meals.data, mealItems.data, favEntries.data, favItems.data]);

  const pick = (cand: Candidate<Ref>) => {
    const r = cand.ref;
    if ('entry' in r) {
      copyMeal(r.entry, r.items, day, slot);
      done(day, cand.name);
    } else setPortion(cand);
  };

  /** Open the ingredients on the review screen (change amounts), then log as a new meal. */
  const adjust = (cand: Candidate<Ref>, mult = 1) => {
    setPortion(null);
    const r = cand.ref;
    startDraftFrom(day, slot, 'entry' in r ? r.entry.title : cand.name, itemsOf(r, mult));
    router.push('/diet/review');
  };

  const loading = entries.isLoading || foods.isLoading || meals.isLoading;
  const results = searchCandidates(candidates, q);
  const recent = recentOf(candidates, 6);
  const frequent = frequentOf(candidates, 6).filter((f) => !recent.some((r) => r.key === f.key));
  const favorites = candidates.filter((x) => x.favorite).slice(0, 8);
  const base = portion ? ('food' in portion.ref ? macrosOf([portion.ref.food]) : 'meal' in portion.ref ? macrosOf(portion.ref.items) : null) : null;

  return (
    <View style={{ gap: spacing.lg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: c.surfaceRaised, borderRadius: radius.sm, paddingHorizontal: spacing.md, minHeight: control.md }}>
        <Icon name="search" size={icon.md} tone="textSecondary" />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder={t('Search foods and meals')}
          placeholderTextColor={c.textMuted}
          selectionColor={c.accent}
          returnKeyType="search"
          autoCorrect={false}
          accessibilityLabel={t('Search foods')}
          style={[{ flex: 1, color: c.text, fontSize: font.md, paddingVertical: spacing.sm }, ff]}
        />
        {q ? <IconButton icon="x" color="textSecondary" onPress={() => setQ('')} label={t('Clear search')} /> : null}
      </View>

      {loading ? (
        <SkeletonRows rows={4} />
      ) : q.trim() ? (
        results.length ? (
          <ResultList list={results} onPick={pick} onAdjust={adjust} />
        ) : (
          <EmptyState compact icon="search" title={t('No matches for “{q}”', { q: q.trim() })} message={t('Describe it with AI, or quick add the calories.')} />
        )
      ) : candidates.length === 0 ? (
        <EmptyState compact icon="utensils" title={t('Nothing logged yet')} message={t('Describe your first meal with AI or quick add calories. It will show up here next time.')} />
      ) : (
        <>
          {recent.length ? <Section title={t('Recent')} list={recent} onPick={pick} onAdjust={adjust} /> : null}
          {frequent.length ? <Section title={t('Frequent')} list={frequent} onPick={pick} onAdjust={adjust} /> : null}
          {favorites.length ? <Section title={t('Favorites')} list={favorites} onPick={pick} onAdjust={adjust} /> : null}
        </>
      )}

      <PortionSheet
        key={portion?.key ?? 'none'}
        title={portion?.name ?? ''}
        subtitle={portion && 'food' in portion.ref ? t('Per serving: {serving}', { serving: portion.ref.food.serving }) : t('Saved meal')}
        base={base}
        onClose={() => setPortion(null)}
        onLog={(mult) => {
          if (!portion) return;
          const r = portion.ref;
          if ('food' in r) logFood(r.food, mult, day, slot);
          else if ('meal' in r) logSavedMeal(r.meal, r.items, mult, day, slot);
          setPortion(null);
          done(day, portion.name);
        }}
        onAdjust={(mult) => portion && adjust(portion, mult)}
      />
    </View>
  );
}

type Pick = { onPick: (c: Candidate<Ref>) => void; onAdjust: (c: Candidate<Ref>) => void };

function Section({ title, list, onPick, onAdjust }: { title: string; list: Candidate<Ref>[] } & Pick) {
  return (
    <View style={{ gap: spacing.sm }}>
      <SectionHeader title={title} />
      <ResultList list={list} onPick={onPick} onAdjust={onAdjust} />
    </View>
  );
}

const KIND_LABEL = { entry: tk('Logged'), food: tk('Ingredient'), saved: tk('Saved meal') } as const;

function ResultList({ list, onPick, onAdjust }: { list: Candidate<Ref>[] } & Pick) {
  return (
    <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
      <Rows>
        {list.map((cand) => (
          <ResultRow key={cand.key} cand={cand} onPress={() => onPick(cand)} onAdjust={() => onAdjust(cand)} />
        ))}
      </Rows>
    </Card>
  );
}

function ResultRow({ cand, onPress, onAdjust }: { cand: Candidate<Ref>; onPress: () => void; onAdjust: () => void }) {
  const r = cand.ref;
  const sub = 'food' in r ? r.food.serving : 'entry' in r && cand.count > 1 ? `${t(KIND_LABEL.entry)} ${cand.count}×` : t(KIND_LABEL[cand.kind]);
  const oneTap = cand.kind === 'entry';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${oneTap ? t('Log again') : t('Choose servings')}: ${cand.name}, ${Math.round(cand.kcal)} kcal`}
      style={({ pressed }) => ({ minHeight: control.lg, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm, opacity: pressed ? motion.pressedOpacity : 1 })}>
      <View style={{ flex: 1 }}>
        <Text weight="medium" numberOfLines={2}>
          {cand.name}
        </Text>
        <Text size="xs" color="textSecondary" numberOfLines={1}>
          {sub}
        </Text>
      </View>
      <Text size="sm" weight="semibold">
        {groupNumber(cand.kcal)}
        <Text size="xs" color="textSecondary">
          {' kcal'}
        </Text>
      </Text>
      {oneTap ? <IconButton icon="pencil" color="textSecondary" size={icon.sm} onPress={onAdjust} label={t('Change amounts, then log')} /> : null}
      <Icon name={oneTap ? 'plus' : 'chevron-right'} size={icon.md} tone={oneTap ? 'accent' : 'textMuted'} />
    </Pressable>
  );
}
