import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeOut, LinearTransition, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { Card, Divider, Icon, IconButton, SwipeToDelete, Text } from '@/components';
import type { MealEntryItemRow, MealEntryRow } from '@/lib/db-types';
import { toast } from '@/lib/toast';
import { groupNumber } from '@/lib/units';
import { control, icon, motion, spacing, useTheme } from '@/theme';
import { deleteMeal, restoreMeal } from '../api/mutations';
import { sumMacros } from '../logic/totals';
import { isFresh, useJustLogged } from '../state/justLogged';
import { t } from '@/lib/i18n';

/**
 * The day's meals in one card: "Meals · 1,520 kcal  +", then each logged meal
 * as a plain row (name, macros, kcal right-aligned), in the order they were
 * logged. Swipe left to delete (Undo). (No breakfast/lunch/dinner split in the
 * UI; entries still store a slot from the time of day.)
 */
export function MealSlotSection({
  entries: unsorted,
  items,
  onAdd,
  onOpenEntry,
  onEntryActions,
}: {
  enterIndex?: number;
  entries: MealEntryRow[];
  items: MealEntryItemRow[];
  onAdd: () => void;
  onOpenEntry: (e: MealEntryRow) => void;
  onEntryActions: (e: MealEntryRow) => void;
}) {
  const entries = [...unsorted].sort((a, b) => a.logged_at.localeCompare(b.logged_at));
  const slotItems = items.filter((i) => entries.some((e) => e.id === i.meal_entry_id));
  const total = sumMacros(slotItems.map((i) => ({ ...i, calories: Number(i.calories) })));
  return (
    <Card padded={false} animateLayout>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingLeft: spacing.lg, paddingRight: spacing.xs, minHeight: control.lg }}>
        <Text weight="semibold" style={{ flex: 1 }}>
          {t('Meals')}
        </Text>
        {entries.length ? (
          <Text size="sm" color="textSecondary">
            {groupNumber(total.calories)} kcal
          </Text>
        ) : null}
        <IconButton icon="plus" color="accent" onPress={onAdd} label={t('Log meal')} />
      </View>
      {entries.map((e) => (
        <Animated.View key={e.id} exiting={FadeOut.duration(motion.fast)} layout={LinearTransition.duration(motion.base)}>
          <View style={{ paddingLeft: spacing.lg }}>
            <Divider />
          </View>
          <SwipeToDelete
            onDelete={() => {
              const mine = items.filter((i) => i.meal_entry_id === e.id);
              deleteMeal(e, items);
              toast.info(t('Deleted {name}', { name: e.title || t('meal') }), { label: t('Undo'), onPress: () => restoreMeal(e, mine) });
            }}>
            <EntryRow entry={e} items={items.filter((i) => i.meal_entry_id === e.id)} onPress={() => onOpenEntry(e)} onLongPress={() => onEntryActions(e)} />
          </SwipeToDelete>
        </Animated.View>
      ))}
    </Card>
  );
}

function EntryRow({ entry, items, onPress, onLongPress }: { entry: MealEntryRow; items: MealEntryItemRow[]; onPress: () => void; onLongPress: () => void }) {
  const { c } = useTheme();
  const tv = sumMacros(items.map((i) => ({ ...i })));
  // A just-logged meal briefly highlights so you can see where it landed.
  const fresh = useJustLogged((s) => isFresh(entry.id, s));
  const flash = useSharedValue(fresh ? 1 : 0);
  useEffect(() => {
    if (fresh) flash.value = withDelay(400, withTiming(0, { duration: 1200 }));
  }, [fresh, flash]);
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value }));
  return (
    <View>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: c.accentSoft }, flashStyle]} />
      <Pressable
        onPress={onPress}
        onLongPress={onLongPress}
        accessibilityRole="button"
        accessibilityHint={t('Long-press for more actions')}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: control.lg, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, opacity: pressed ? motion.pressedOpacity : 1 })}>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
            {entry.is_favorite ? <Icon name="star" size={icon.sm - 2} tone="textSecondary" /> : null}
            <Text weight="medium" numberOfLines={2} style={{ flexShrink: 1 }}>
              {entry.title || t('Meal')}
            </Text>
          </View>
          <Text size="xs" color="textSecondary" numberOfLines={1}>
            {t('P')} {Math.round(tv.protein_g)} · {t('C')} {Math.round(tv.carbs_g)} · {t('F')} {Math.round(tv.fat_g)}
            {entry.note ? ` · ${entry.note}` : ''}
          </Text>
        </View>
        <Text weight="semibold">
          {groupNumber(tv.calories)}
          <Text size="xs" color="textSecondary">
            {' kcal'}
          </Text>
        </Text>
      </Pressable>
    </View>
  );
}
