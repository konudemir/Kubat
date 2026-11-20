import { TextInput, View } from 'react-native';

import { Button, IconButton, Text } from '@/components';
import { font, radius, spacing, useTheme } from '@/theme';
import { sumMacros } from '../logic/totals';
import { emptyDraftItem, fromDraftItem, type DraftItem } from '../state/draft';

type Field = keyof Omit<DraftItem, 'key'>;

/** Editable list of meal items (review screen, saved meals). */
export function MealItemsEditor({ items, onChange }: { items: DraftItem[]; onChange: (items: DraftItem[]) => void }) {
  const update = (key: string, field: Field, value: string) => onChange(items.map((i) => (i.key === key ? { ...i, [field]: value } : i)));
  const total = sumMacros(items.map(fromDraftItem));
  return (
    <View style={{ gap: spacing.md }}>
      {items.map((it) => (
        <ItemCard key={it.key} item={it} onField={(f, v) => update(it.key, f, v)} onDelete={() => onChange(items.filter((i) => i.key !== it.key))} />
      ))}
      <Button title="Add item" icon="add" variant="secondary" onPress={() => onChange([...items, emptyDraftItem()])} />
      <TotalsLine total={total} />
    </View>
  );
}

function ItemCard({ item, onField, onDelete }: { item: DraftItem; onField: (f: Field, v: string) => void; onDelete: () => void }) {
  const { c } = useTheme();
  return (
    <View style={{ backgroundColor: c.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: c.border, padding: spacing.md, gap: spacing.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <TextInput
          value={item.name}
          onChangeText={(v) => onField('name', v)}
          placeholder="Food name"
          placeholderTextColor={c.textMuted}
          style={{ flex: 1, color: c.text, fontSize: font.md, fontWeight: '600', paddingVertical: spacing.xs }}
        />
        <IconButton icon="trash-outline" color="danger" onPress={onDelete} label="Delete item" size={20} />
      </View>
      <TextInput
        value={item.amount}
        onChangeText={(v) => onField('amount', v)}
        placeholder="Amount (e.g. 150 g)"
        placeholderTextColor={c.textMuted}
        style={{ color: c.textSecondary, fontSize: font.sm, paddingVertical: spacing.xs }}
      />
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <NumField label="kcal" color="calories" value={item.calories} onChange={(v) => onField('calories', v)} />
        <NumField label="Protein" color="protein" value={item.protein_g} onChange={(v) => onField('protein_g', v)} />
        <NumField label="Carbs" color="carbs" value={item.carbs_g} onChange={(v) => onField('carbs_g', v)} />
        <NumField label="Fat" color="fat" value={item.fat_g} onChange={(v) => onField('fat_g', v)} />
      </View>
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <NumField label="Fiber" color="textSecondary" value={item.fiber_g} onChange={(v) => onField('fiber_g', v)} placeholder="–" />
        <NumField label="Sugar" color="textSecondary" value={item.sugar_g} onChange={(v) => onField('sugar_g', v)} placeholder="–" />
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
  return (
    <View style={{ flex: 1, gap: 2 }}>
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
        style={{ backgroundColor: c.surfaceRaised, borderRadius: radius.sm, color: c.text, fontSize: font.md, textAlign: 'center', height: 40, padding: 0 }}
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
        P {Math.round(total.protein_g)}g
      </Text>
      <Text color="carbs" weight="semibold">
        C {Math.round(total.carbs_g)}g
      </Text>
      <Text color="fat" weight="semibold">
        F {Math.round(total.fat_g)}g
      </Text>
    </View>
  );
}
