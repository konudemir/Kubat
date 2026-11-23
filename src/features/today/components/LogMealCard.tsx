import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Button, Card, Divider, Icon, Label, Text } from '@/components';
import { copyMeal } from '@/features/diet/api/mutations';
import { recentRange, useEntries, useEntryItems } from '@/features/diet/api/queries';
import { sumMacros } from '@/features/diet/logic/totals';
import { useMealDraft } from '@/features/diet/state/draft';
import { slotLabel, slotForTime, type MealSlot } from '@/features/diet/types';
import { usePremium } from '@/features/premium/api';
import type { MealEntryItemRow, MealEntryRow } from '@/lib/db-types';
import { formatDayLabel, today } from '@/lib/dates';
import { toast } from '@/lib/toast';
import { groupNumber } from '@/lib/units';
import { control, icon, motion, spacing } from '@/theme';
import { pickRepeatMeal } from '../logic/today';
import { t } from '@/lib/i18n';

/**
 * The main action on Today: log the meal that fits the time of day.
 * Shows what's already logged in that meal (tap to edit) and every way to
 * add to it: search, AI prompt (copy/paste), Log with AI (premium), repeat.
 */
export function LogMealCard({ day, entries, items }: { day: string; entries: MealEntryRow[]; items: MealEntryItemRow[] }) {
  const premium = usePremium();
  const slot: MealSlot = slotForTime();
  const mine = entries.filter((e) => e.slot === slot);
  const mineItems = items.filter((i) => mine.some((e) => e.id === i.meal_entry_id));
  const total = sumMacros(mineItems.map((i) => ({ ...i, calories: Number(i.calories) })));

  const [from, to] = recentRange();
  const recent = useEntries(from, to);
  const recentItems = useEntryItems(from, to);
  const repeat = pickRepeatMeal(recent.data ?? [], slot, day);
  const repeatItems = repeat ? (recentItems.data ?? []).filter((i) => i.meal_entry_id === repeat.id) : [];
  const repeatKcal = sumMacros(repeatItems.map((i) => ({ ...i, calories: Number(i.calories) }))).calories;

  const open = (mode: 'ai' | 'search') => {
    useMealDraft.getState().reset(day, slot);
    router.push({ pathname: '/diet/add', params: { mode } });
  };

  const repeatLast = () => {
    if (!repeat) return;
    copyMeal(repeat, repeatItems, day, slot);
    toast.success(t('Logged {meal} · {kcal} kcal', { meal: repeat.title || t('meal'), kcal: groupNumber(repeatKcal) }));
  };

  return (
    <Card style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm }}>
        <View style={{ flex: 1 }}>
          <Label>{day === today() ? t('Log meal') : `${t('Log meal')} · ${formatDayLabel(day)}`}</Label>
          <Text size="xl" weight="bold" numberOfLines={1}>
            {slotLabel(slot)}
          </Text>
        </View>
        <Text size="sm" color="textSecondary" style={{ paddingBottom: spacing.xs }}>
          {mine.length ? t('{kcal} kcal so far', { kcal: groupNumber(total.calories) }) : t('Nothing logged yet')}
        </Text>
      </View>

      {mine.length ? (
        <View>
          {mine.map((e, i) => {
            const tot = sumMacros(items.filter((it) => it.meal_entry_id === e.id).map((it) => ({ ...it, calories: Number(it.calories) })));
            return (
              <View key={e.id}>
                {i > 0 ? <Divider /> : null}
                <Pressable
                  onPress={() => router.push({ pathname: '/diet/review', params: { entryId: e.id, date: e.date } })}
                  accessibilityRole="button"
                  accessibilityLabel={t('Edit {name}', { name: e.title || t('meal') })}
                  style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: control.md, opacity: pressed ? motion.pressedOpacity : 1 })}>
                  <Text weight="medium" style={{ flex: 1 }} numberOfLines={1}>
                    {e.title || t('Meal')}
                  </Text>
                  <Text size="sm" weight="semibold">
                    {groupNumber(tot.calories)}
                    <Text size="xs" color="textSecondary">
                      {' kcal'}
                    </Text>
                  </Text>
                  <Icon name="pencil" size={icon.sm} tone="textSecondary" />
                </Pressable>
              </View>
            );
          })}
        </View>
      ) : null}

      <Button title={t('Search food')} icon="search" large onPress={() => open('search')} />
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <Button title={t('AI prompt')} icon="copy" variant="secondary" small onPress={() => open('ai')} style={{ flex: 1 }} />
        {premium ? <Button title={t('Log with AI')} icon="sparkles" variant="secondary" small onPress={() => open('ai')} style={{ flex: 1 }} /> : null}
      </View>
      {repeat ? (
        <Button title={t('Repeat {meal} · {kcal} kcal', { meal: repeat.title || t('last meal'), kcal: groupNumber(repeatKcal) })} icon="repeat" variant="ghost" small onPress={repeatLast} />
      ) : null}
    </Card>
  );
}
