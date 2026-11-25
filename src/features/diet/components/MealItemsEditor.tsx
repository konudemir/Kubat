import { useRef } from 'react';
import { TextInput, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition, ZoomOut } from 'react-native-reanimated';

import { AnimatedNumber, Button, Chip, IconButton, Text, useFontStyle } from '@/components';
import { font, radius, spacing, useTheme } from '@/theme';
import { parseAmount, scaleBy, withAmount } from '../logic/scale';
import { sumMacros } from '../logic/totals';
import { emptyDraftItem, fromDraftItem, type DraftItem } from '../state/draft';
import { t } from '@/lib/i18n';
import { groupNumber, trimNumber } from '@/lib/units';

type Field = keyof Omit<DraftItem, 'key'>;

/** Editable list of meal items (review screen, saved meals). `stagger`: items pop in one by one (fresh AI parse). */
export function MealItemsEditor({ items, onChange, stagger }: { items: DraftItem[]; onChange: (items: DraftItem[]) => void; stagger?: boolean }) {
  const update = (key: string, field: Field, value: string) => onChange(items.map((i) => (i.key === key ? { ...i, [field]: value } : i)));
  const replace = (next: DraftItem) => onChange(items.map((i) => (i.key === next.key ? next : i)));
  const total = sumMacros(items.map(fromDraftItem));
  return (
    <View style={{ gap: spacing.md }}>
      {items.map((it, i) => (
        <Animated.View
          key={it.key}
          entering={FadeInDown.delay(stagger ? 120 + i * 110 : 0).springify().damping(13).mass(0.8)}
          exiting={ZoomOut.duration(180)}
          layout={LinearTransition.springify().damping(18)}>
          <ItemCard item={it} onField={(f, v) => update(it.key, f, v)} onItem={replace} onDelete={() => onChange(items.filter((x) => x.key !== it.key))} />
        </Animated.View>
      ))}
      <Button title={t('Add item')} icon="plus" variant="secondary" onPress={() => onChange([...items, emptyDraftItem()])} />
      <TotalsLine total={total} />
    </View>
  );
}

const FACTORS = [0.5, 1.5, 2];

function ItemCard({ item, onField, onItem, onDelete }: { item: DraftItem; onField: (f: Field, v: string) => void; onItem: (i: DraftItem) => void; onDelete: () => void }) {
  // The item as it was when the amount field got focus: numbers scale from it, so typing "2", "20", "200" never compounds rounding.
  const base = useRef<DraftItem | null>(null);
  const { c } = useTheme();
  const ff = useFontStyle('semibold');
  const regular = useFontStyle('regular');
  const kcal = Number(item.calories.replace(',', '.')) || 0;
  return (
    <View style={{ backgroundColor: c.surface, borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <TextInput
          value={item.name}
          onChangeText={(v) => onField('name', v)}
          placeholder={t('Food name')}
          placeholderTextColor={c.textMuted}
          style={[{ flex: 1, color: c.text, fontSize: font.md, paddingVertical: spacing.xs }, ff]}
        />
        <AnimatedNumber value={kcal} weight="bold" color="calories" format={(n) => `${groupNumber(Math.round(n))} kcal`} duration={900} numberOfLines={1} />
        <IconButton icon="trash" color="danger" onPress={onDelete} label={t('Delete item')} size={20} />
      </View>
      <TextInput
        value={item.amount}
        onFocus={() => (base.current = item)}
        onBlur={() => (base.current = null)}
        onChangeText={(v) => onItem(withAmount(base.current ?? item, v))}
        placeholder={t('Amount (e.g. 150 g)')}
        placeholderTextColor={c.textMuted}
        style={[{ color: c.textSecondary, fontSize: font.sm, paddingVertical: spacing.xs }, regular]}
      />
      {parseAmount(item.amount) ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <Text size="xs" color="textMuted" style={{ flex: 1 }}>
            {t('Change the amount and the numbers follow')}
          </Text>
          {FACTORS.map((f) => (
            <Chip key={f} small label={`${f === 0.5 ? '½' : trimNumber(f, 1)}×`} onPress={() => onItem(scaleBy(item, f))} />
          ))}
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <NumField label={t('kcal')} color="calories" value={item.calories} onChange={(v) => onField('calories', v)} />
        <NumField label={t('Protein')} color="protein" value={item.protein_g} onChange={(v) => onField('protein_g', v)} />
        <NumField label={t('Carbs')} color="carbs" value={item.carbs_g} onChange={(v) => onField('carbs_g', v)} />
        <NumField label={t('Fat')} color="fat" value={item.fat_g} onChange={(v) => onField('fat_g', v)} />
      </View>
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <NumField label={t('Fiber')} color="textSecondary" value={item.fiber_g} onChange={(v) => onField('fiber_g', v)} placeholder="–" />
        <NumField label={t('Sugar')} color="textSecondary" value={item.sugar_g} onChange={(v) => onField('sugar_g', v)} placeholder="–" />
        <View style={{ flex: 2 }} />
      </View>
    </View>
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
        style={[{ backgroundColor: c.surfaceRaised, borderRadius: radius.sm, color: c.text, fontSize: font.md, textAlign: 'center', height: 40, padding: 0 }, ff]}
      />
    </View>
  );
}

export function TotalsLine({ total }: { total: { calories: number; protein_g: number; carbs_g: number; fat_g: number } }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: spacing.xs }}>
      <Text weight="bold" color="calories">
        {Math.round(total.calories)} kcal
      </Text>
      <Text color="protein" weight="semibold">
        {t('P')} {Math.round(total.protein_g)}g
      </Text>
      <Text color="carbs" weight="semibold">
        {t('C')} {Math.round(total.carbs_g)}g
      </Text>
      <Text color="fat" weight="semibold">
        {t('F')} {Math.round(total.fat_g)}g
      </Text>
    </View>
  );
}
