import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { Icon, IconButton, Rows, Sheet, Text, useFontStyle } from '@/components';
import { haptic } from '@/lib/haptics';
import { currentLang, t } from '@/lib/i18n';
import { useSettings } from '@/lib/settings';
import { parseDecimal, trimNumber } from '@/lib/units';
import { control, font, icon, motion, radius, spacing, useTheme } from '@/theme';
import { parseQty, unitOptions } from '../logic/amount';
import { setQuantity, setUnit, stepItem, typeAmount } from '../logic/ingredient';
import type { DraftItem } from '../state/draft';
import { Pressable } from '@/components/Pressable';

/**
 * An ingredient's amount: [−] 2 [+] [slices ▾]. Steps and typed numbers scale kcal and
 * macros; the unit chip switches to units it converts to (slices ↔ g, tbsp ↔ ml) or
 * to typing the amount freely. Amounts without a number ("a handful") are plain text.
 */
export function AmountControl({ item, onItem }: { item: DraftItem; onItem: (i: DraftItem) => void }) {
  const { c } = useTheme();
  const ff = useFontStyle('semibold');
  const regular = useFontStyle('regular');
  const lang = currentLang();
  const imperial = useSettings((s) => s.units.weight === 'lb');
  const [free, setFree] = useState(false);
  const [units, setUnits] = useState(false);
  const [typing, setTyping] = useState<string | null>(null);
  const q = parseQty(item.amount);
  const baseQ = parseQty(item.base?.amount ?? item.amount);
  const options = baseQ ? unitOptions(baseQ, lang, imperial) : [];
  if (q && !options.some((o) => o.key === q.key)) options.unshift({ key: q.key, label: q.unit.split(/\s+/)[0] || q.key });

  if (!q || free) {
    return (
      <TextInput
        value={item.amount}
        autoFocus={free}
        onChangeText={(v) => onItem(typeAmount(item, v))}
        onBlur={() => setFree(false)}
        placeholder={t('Amount (e.g. 150 g)')}
        placeholderTextColor={c.textMuted}
        style={[{ backgroundColor: c.surfaceRaised, borderRadius: radius.sm, color: c.text, fontSize: font.sm, minHeight: control.xs, paddingHorizontal: spacing.md }, regular]}
      />
    );
  }

  const step = (dir: 1 | -1) => {
    haptic.select();
    onItem(stepItem(item, dir, lang));
  };
  const commit = () => {
    const v = typing === null ? null : parseDecimal(typing);
    setTyping(null);
    if (v !== null && v > 0) onItem(setQuantity(item, v, lang));
  };
  const label = q.unit ? (q.eq ? `${q.unit} (${trimNumber(q.eq.value, 0)} ${q.eq.key === 'ml' ? 'ml' : 'g'})` : q.unit) : t('servings');

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, flex: 1 }}>
      <IconButton icon="minus" soft size={icon.sm} onPress={() => step(-1)} label={t('Less')} />
      <TextInput
        value={typing ?? trimNumber(q.value, 2)}
        onFocus={() => setTyping(trimNumber(q.value, 2))}
        onChangeText={setTyping}
        onBlur={commit}
        onSubmitEditing={commit}
        keyboardType="decimal-pad"
        selectTextOnFocus
        accessibilityLabel={t('Amount')}
        style={[{ width: control.md + spacing.lg, backgroundColor: c.surfaceRaised, borderRadius: radius.sm, color: c.text, fontSize: font.md, textAlign: 'center', height: control.xs, paddingHorizontal: spacing.xs }, ff]}
      />
      <IconButton icon="plus" soft size={icon.sm} onPress={() => step(1)} label={t('More')} />
      <Pressable
        onPress={() => setUnits(true)}
        accessibilityRole="button"
        accessibilityLabel={t('Change unit')}
        style={({ pressed }) => ({ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 2, paddingVertical: spacing.xs, paddingLeft: spacing.xs, opacity: pressed ? motion.pressedOpacity : 1 })}>
        <Text size="sm" color="textSecondary" numberOfLines={1} style={{ flexShrink: 1 }}>
          {label}
        </Text>
        <Icon name="chevron-down" size={icon.sm} tone="textMuted" />
      </Pressable>
      <Sheet visible={units} onClose={() => setUnits(false)} title={t('Show the amount in')}>
        <Rows>
          {options.map((o) => (
            <UnitRow
              key={o.key}
              label={o.label || t('servings')}
              selected={o.key === q.key}
              onPress={() => {
                setUnits(false);
                onItem(setUnit(item, o.key, lang));
              }}
            />
          ))}
          <UnitRow
            label={t('Type another amount…')}
            onPress={() => {
              setUnits(false);
              setFree(true);
            }}
          />
        </Rows>
      </Sheet>
    </View>
  );
}

function UnitRow({ label, selected, onPress }: { label: string; selected?: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      style={({ pressed }) => ({ minHeight: control.md, flexDirection: 'row', alignItems: 'center', opacity: pressed ? motion.pressedOpacity : 1 })}>
      <Text weight={selected ? 'semibold' : 'regular'} style={{ flex: 1 }}>
        {label}
      </Text>
      {selected ? <Icon name="check" size={icon.md} tone="accent" /> : null}
    </Pressable>
  );
}
