import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { NumberCell, Text } from '@/components';
import { parseDecimal, trimNumber, weightFromDisplay, weightToDisplay, type WeightUnit } from '@/lib/units';
import { radius, spacing, useTheme } from '@/theme';
import type { ActiveSet } from '../types';

const TYPE_LABEL = { normal: '', warmup: 'W', drop: 'D', failure: 'F' } as const;

export type PrevSet = { weight_kg: number; reps: number } | undefined;

export function SetHeader({ unit }: { unit: WeightUnit }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.xs }}>
      <Text size="xs" color="textMuted" style={{ width: 32, textAlign: 'center' }}>
        SET
      </Text>
      <Text size="xs" color="textMuted" style={{ flex: 1 }}>
        PREVIOUS
      </Text>
      <Text size="xs" color="textMuted" style={{ width: 70, textAlign: 'center' }}>
        {unit.toUpperCase()}
      </Text>
      <Text size="xs" color="textMuted" style={{ width: 56, textAlign: 'center' }}>
        REPS
      </Text>
      <View style={{ width: 44 }} />
    </View>
  );
}

/** One editable set row: weight × reps, previous values, done toggle. */
export function SetRow({
  index,
  set,
  prev,
  unit,
  onChange,
  onToggle,
  onMenu,
}: {
  index: number;
  set: ActiveSet;
  prev: PrevSet;
  unit: WeightUnit;
  onChange: (patch: Partial<ActiveSet>) => void;
  onToggle: () => void;
  onMenu: () => void;
}) {
  const { c } = useTheme();
  const fmtW = (kg: number | null) => (kg === null ? '' : trimNumber(weightToDisplay(kg, unit), 2));
  // Local text state so typing "62." isn't reformatted mid-edit.
  const [w, setW] = useState(fmtW(set.weightKg));
  const [r, setR] = useState(set.reps === null ? '' : String(set.reps));
  useEffect(() => setW(fmtW(set.weightKg)), [set.weightKg, unit]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => setR(set.reps === null ? '' : String(set.reps)), [set.reps]);

  const label = TYPE_LABEL[set.type] || String(index + 1);
  const prevText = prev ? `${trimNumber(weightToDisplay(prev.weight_kg, unit), 1)} × ${prev.reps}` : '—';

  const toggle = () => {
    // Fill blanks from previous values when completing a set.
    if (!set.done && prev) {
      const patch: Partial<ActiveSet> = {};
      if (set.weightKg === null) patch.weightKg = prev.weight_kg;
      if (set.reps === null) patch.reps = prev.reps;
      if (Object.keys(patch).length) onChange(patch);
    }
    onToggle();
  };

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        paddingVertical: 4,
        paddingHorizontal: spacing.xs,
        borderRadius: radius.sm,
        backgroundColor: set.done ? c.successSoft : c.transparent,
      }}>
      <Pressable onPress={onMenu} onLongPress={onMenu} hitSlop={6} style={{ width: 32, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm, backgroundColor: c.surfaceRaised }}>
        <Text weight="bold" color={set.type === 'normal' ? 'text' : set.type === 'warmup' ? 'warning' : 'danger'}>
          {label}
        </Text>
      </Pressable>
      <Pressable
        style={{ flex: 1 }}
        onPress={() => prev && onChange({ weightKg: prev.weight_kg, reps: prev.reps })}
        accessibilityLabel="Use previous values">
        <Text size="sm" color="textSecondary" numberOfLines={1}>
          {prevText}
        </Text>
      </Pressable>
      <NumberCell
        width={70}
        value={w}
        done={set.done}
        placeholder={prev ? trimNumber(weightToDisplay(prev.weight_kg, unit), 1) : '0'}
        onChangeText={(t) => {
          setW(t);
          const n = parseDecimal(t);
          onChange({ weightKg: n === null ? null : weightFromDisplay(n, unit) });
        }}
      />
      <NumberCell
        width={56}
        decimal={false}
        value={r}
        done={set.done}
        placeholder={prev ? String(prev.reps) : '0'}
        onChangeText={(t) => {
          setR(t);
          const n = parseInt(t, 10);
          onChange({ reps: Number.isFinite(n) ? n : null });
        }}
      />
      <Pressable
        onPress={toggle}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: set.done }}
        style={{ width: 44, height: 40, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: set.done ? c.success : c.surfaceRaised }}>
        <Ionicons name="checkmark" size={24} color={set.done ? c.onAccent : c.textMuted} />
      </Pressable>
    </View>
  );
}
