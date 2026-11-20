import { Ionicons } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';
import Animated, { FadeOut, LinearTransition, ZoomIn, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useEffect } from 'react';

import { Card, IconButton, SwipeToDelete, Text } from '@/components';
import { toast } from '@/lib/toast';
import { deleteMeal, restoreMeal } from '../api/mutations';
import { isFresh, useJustLogged } from '../state/justLogged';
import type { MealEntryItemRow, MealEntryRow } from '@/lib/db-types';
import { radius, spacing, useTheme } from '@/theme';
import { sumMacros } from '../logic/totals';
import { SLOT_LABEL, type MealSlot } from '../types';

const SLOT_ICON: Record<MealSlot, keyof typeof Ionicons.glyphMap> = {
  breakfast: 'sunny-outline',
  lunch: 'partly-sunny-outline',
  dinner: 'moon-outline',
  snacks: 'cafe-outline',
};

export function MealSlotSection({
  slot,
  entries,
  items,
  onAdd,
  onOpenEntry,
  onEntryActions,
  enterIndex,
}: {
  enterIndex?: number;
  slot: MealSlot;
  entries: MealEntryRow[];
  items: MealEntryItemRow[];
  onAdd: () => void;
  onOpenEntry: (e: MealEntryRow) => void;
  onEntryActions: (e: MealEntryRow) => void;
}) {
  const slotItems = items.filter((i) => entries.some((e) => e.id === i.meal_entry_id));
  const total = sumMacros(slotItems.map((i) => ({ ...i, calories: Number(i.calories) })));
  const { c } = useTheme();
  return (
    <Card padded={false} enterIndex={enterIndex} animateLayout>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingLeft: spacing.lg, paddingRight: spacing.xs, paddingVertical: spacing.sm }}>
        <View style={{ width: 34, height: 34, borderRadius: radius.md, backgroundColor: c.surfaceRaised, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={SLOT_ICON[slot]} size={18} color={c.calories} />
        </View>
        <Text weight="bold" style={{ flex: 1 }}>
          {SLOT_LABEL[slot]}
        </Text>
        {entries.length ? (
          <Text color="textSecondary" size="sm" tabular>
            {Math.round(total.calories)} kcal
          </Text>
        ) : null}
        <IconButton icon="add-circle" color="accent" size={28} onPress={onAdd} label={`Add ${SLOT_LABEL[slot]}`} />
      </View>
      {entries.map((e) => (
        <Animated.View key={e.id} exiting={FadeOut.duration(160)} layout={LinearTransition.springify().damping(18)}>
          <SwipeToDelete
            onDelete={() => {
              const mine = items.filter((i) => i.meal_entry_id === e.id);
              deleteMeal(e, items);
              toast.info(`Deleted “${e.title || 'Meal'}”`, { label: 'Undo', onPress: () => restoreMeal(e, mine) });
            }}>
            <EntryRow entry={e} items={items.filter((i) => i.meal_entry_id === e.id)} onPress={() => onOpenEntry(e)} onLongPress={() => onEntryActions(e)} onMore={() => onEntryActions(e)} />
          </SwipeToDelete>
        </Animated.View>
      ))}
    </Card>
  );
}

function EntryRow({ entry, items, onPress, onLongPress, onMore }: { entry: MealEntryRow; items: MealEntryItemRow[]; onPress: () => void; onLongPress: () => void; onMore: () => void }) {
  const { c } = useTheme();
  const t = sumMacros(items.map((i) => ({ ...i })));
  const fresh = useJustLogged((s) => isFresh(entry.id, s));
  const flash = useSharedValue(fresh ? 1 : 0);
  useEffect(() => {
    if (fresh) flash.value = withDelay(500, withTiming(0, { duration: 1600 }));
  }, [fresh, flash]);
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value }));
  const row = (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        paddingLeft: spacing.lg,
        paddingVertical: spacing.sm,
        borderTopWidth: 1,
        borderTopColor: c.border,
        backgroundColor: pressed ? c.surfaceRaised : c.transparent,
      })}>
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
          {entry.is_favorite ? <Ionicons name="star" size={14} color={c.warning} /> : null}
          <Text weight="medium" numberOfLines={1} style={{ flexShrink: 1 }}>
            {entry.title || 'Meal'}
          </Text>
        </View>
        <Text size="xs" color="textSecondary" tabular>
          <Text size="xs" color="calories" weight="semibold">
            {Math.round(t.calories)} kcal
          </Text>
          {'  '}P {Math.round(t.protein_g)} · C {Math.round(t.carbs_g)} · F {Math.round(t.fat_g)}
          {entry.note ? `  ·  ${entry.note}` : ''}
        </Text>
      </View>
      <IconButton icon="ellipsis-vertical" color="textSecondary" size={18} onPress={onMore} label="Entry actions" />
    </Pressable>
  );
  return (
    <Animated.View entering={fresh ? ZoomIn.springify().damping(12) : undefined}>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: c.accentSoft }, flashStyle]} />
      {row}
    </Animated.View>
  );
}
