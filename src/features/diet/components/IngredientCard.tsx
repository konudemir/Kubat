import { TextInput, View } from 'react-native';

import { Icon, IconButton, Text, useFontStyle } from '@/components';
import { t } from '@/lib/i18n';
import { groupNumber } from '@/lib/units';
import { control, font, icon, motion, radius, spacing, useTheme } from '@/theme';
import { setNumber } from '../logic/ingredient';
import type { DraftItem } from '../state/draft';
import { AmountControl } from './AmountControl';
import { Pressable } from '@/components/Pressable';

type NumKey = 'calories' | 'protein_g' | 'carbs_g' | 'fat_g' | 'fiber_g' | 'sugar_g';

/**
 * One ingredient of a meal: name, kcal, amount (+/− and unit, numbers follow), macros,
 * and "Save ingredient" (keeps it in My ingredients when the meal is saved).
 * `saved` = an ingredient with this name is already in My ingredients.
 */
export function IngredientCard({ item, saved, onItem, onDelete }: { item: DraftItem; saved: boolean; onItem: (i: DraftItem) => void; onDelete: () => void }) {
  const { c } = useTheme();
  const ff = useFontStyle('semibold');
  const kcal = Number(item.calories.replace(',', '.')) || 0;
  const num = (field: NumKey) => (v: string) => onItem(setNumber(item, field, v));
  return (
    <View style={{ backgroundColor: c.surface, borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <TextInput
          value={item.name}
          onChangeText={(v) => onItem({ ...item, name: v })}
          placeholder={t('Ingredient name')}
          placeholderTextColor={c.textMuted}
          style={[{ flex: 1, minWidth: 0, color: c.text, fontSize: font.md, paddingVertical: spacing.xs }, ff]}
        />
        <Text weight="bold" color="calories" numberOfLines={1} style={{ flexShrink: 0 }}>
          {groupNumber(Math.round(kcal))}
          {' kcal'}
        </Text>
        <IconButton icon="trash" color="danger" onPress={onDelete} label={t('Delete item')} size={20} />
      </View>
      <AmountControl item={item} onItem={onItem} />
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <NumField label={t('kcal')} color="calories" value={item.calories} onChange={num('calories')} />
        <NumField label={t('Protein')} color="protein" value={item.protein_g} onChange={num('protein_g')} />
        <NumField label={t('Carbs')} color="carbs" value={item.carbs_g} onChange={num('carbs_g')} />
        <NumField label={t('Fat')} color="fat" value={item.fat_g} onChange={num('fat_g')} />
      </View>
      <View style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-end' }}>
        <NumField label={t('Fiber')} color="textSecondary" value={item.fiber_g} onChange={num('fiber_g')} placeholder="–" />
        <NumField label={t('Sugar')} color="textSecondary" value={item.sugar_g} onChange={num('sugar_g')} placeholder="–" />
        <View style={{ flex: 2, alignItems: 'flex-end' }}>
          <SaveToggle saved={saved} on={!!item.saveIngredient} onToggle={() => onItem({ ...item, saveIngredient: !item.saveIngredient })} />
        </View>
      </View>
    </View>
  );
}

/** "Save ingredient" ↔ "Will be saved"; "In My ingredients" when it already is. */
function SaveToggle({ saved, on, onToggle }: { saved: boolean; on: boolean; onToggle: () => void }) {
  const { c } = useTheme();
  if (saved) {
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minHeight: control.xs }}>
        <Icon name="check" size={icon.sm} tone="textMuted" />
        <Text size="xs" color="textMuted" numberOfLines={1}>
          {t('In My ingredients')}
        </Text>
      </View>
    );
  }
  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      hitSlop={spacing.sm}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
        minHeight: control.xs,
        paddingHorizontal: spacing.sm,
        borderRadius: radius.md,
        backgroundColor: on ? c.text : 'transparent',
        opacity: pressed ? motion.pressedOpacity : 1,
      })}>
      <Icon name={on ? 'check' : 'bookmark'} size={icon.sm} color={on ? c.bg : c.textSecondary} />
      <Text size="xs" weight="semibold" color={on ? 'bg' : 'textSecondary'} numberOfLines={1}>
        {on ? t('Will be saved') : t('Save ingredient')}
      </Text>
    </Pressable>
  );
}

function NumField({
  label,
  value,
  onChange,
  color,
  placeholder = '0',
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  color: 'calories' | 'protein' | 'carbs' | 'fat' | 'textSecondary';
  placeholder?: string;
}) {
  const { c } = useTheme();
  const ff = useFontStyle('semibold');
  return (
    <View style={{ flex: 1 }}>
      <Text size="xs" color={color} weight="semibold">
        {label}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        keyboardType="decimal-pad"
        placeholder={placeholder}
        placeholderTextColor={c.textMuted}
        selectTextOnFocus
        style={[{ backgroundColor: c.surfaceRaised, borderRadius: radius.sm, color: c.text, fontSize: font.md, textAlign: 'center', height: control.xs + spacing.xs, padding: 0 }, ff]}
      />
    </View>
  );
}
