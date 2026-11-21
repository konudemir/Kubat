import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { Easing, interpolateColor, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import { Caps, Icon, NumberCell, Text } from '@/components';
import { parseDecimal, trimNumber, weightFromDisplay, weightToDisplay, type WeightUnit } from '@/lib/units';
import { icon, motion, radius, spacing, touch, useTheme } from '@/theme';
import type { ActiveSet } from '../types';

const TYPE_LABEL = { normal: '', warmup: 'W', drop: 'D', failure: 'F' } as const;

/** Column widths shared by the header and every row (dp). */
export const SET_COLS = { set: 36, weight: 76, reps: 60, check: touch.min } as const;

export type PrevSet = { weight_kg: number; reps: number } | undefined;

export function SetHeader({ unit }: { unit: WeightUnit }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.sm }}>
      <Caps style={{ width: SET_COLS.set, textAlign: 'center' }}>Set</Caps>
      <Caps style={{ flex: 1 }}>Previous</Caps>
      <Caps style={{ width: SET_COLS.weight, textAlign: 'center' }}>{unit}</Caps>
      <Caps style={{ width: SET_COLS.reps, textAlign: 'center' }}>Reps</Caps>
      <View style={{ width: SET_COLS.check, alignItems: 'center' }}>
        <Icon name="check" size={icon.sm} tone="textMuted" />
      </View>
    </View>
  );
}

/**
 * One set: SET · PREVIOUS · weight · reps · ✓. Completing fills blanks from
 * PREVIOUS, tints the row and pops the check (the one animation here).
 */
export function SetRow({
  index,
  set,
  prev,
  unit,
  pr,
  onChange,
  onToggle,
  onMenu,
}: {
  index: number;
  set: ActiveSet;
  prev: PrevSet;
  unit: WeightUnit;
  /** This set is a new personal record. */
  pr?: boolean;
  onChange: (patch: Partial<ActiveSet>) => void;
  onToggle: () => void;
  onMenu: () => void;
}) {
  const { c } = useTheme();
  const reduce = useReducedMotion();
  const fmtW = (kg: number | null) => (kg === null ? '' : trimNumber(weightToDisplay(kg, unit), unit === 'kg' ? 2 : 1));
  // Local text state so typing "62." isn't reformatted mid-edit.
  const [w, setW] = useState(fmtW(set.weightKg));
  const [r, setR] = useState(set.reps === null ? '' : String(set.reps));
  useEffect(() => setW(fmtW(set.weightKg)), [set.weightKg, unit]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => setR(set.reps === null ? '' : String(set.reps)), [set.reps]);

  const fill = useSharedValue(set.done ? 1 : 0);
  const pop = useSharedValue(1);
  useEffect(() => {
    fill.value = withTiming(set.done ? 1 : 0, { duration: motion.base });
    if (set.done && !reduce) pop.value = withSequence(withTiming(0.86, { duration: 80 }), withTiming(1, { duration: motion.base, easing: Easing.out(Easing.back(2)) }));
  }, [set.done, fill, pop, reduce]);
  const rowStyle = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(fill.value, [0, 1], [c.transparent, c.successSoft]) }));
  const checkStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pop.value }],
    backgroundColor: interpolateColor(fill.value, [0, 1], [c.surfaceRaised, c.success]),
  }));

  const label = TYPE_LABEL[set.type] || String(index + 1);
  const prevText = prev ? `${trimNumber(weightToDisplay(prev.weight_kg, unit), 1)} × ${prev.reps}` : '—';

  const toggle = () => {
    // Fill blanks from PREVIOUS when completing a set.
    if (!set.done && prev) {
      const patch: Partial<ActiveSet> = {};
      if (set.weightKg === null) patch.weightKg = prev.weight_kg;
      if (set.reps === null) patch.reps = prev.reps;
      if (Object.keys(patch).length) onChange(patch);
    }
    onToggle();
  };

  return (
    <Animated.View style={[{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: touch.large - spacing.xs, paddingHorizontal: spacing.sm, borderRadius: radius.sm }, rowStyle]}>
      <Pressable
        onPress={onMenu}
        onLongPress={onMenu}
        accessibilityRole="button"
        accessibilityLabel={`Set ${label} options`}
        style={({ pressed }) => ({ width: SET_COLS.set, height: touch.min, alignItems: 'center', justifyContent: 'center', opacity: pressed ? motion.pressedOpacity : 1 })}>
        {pr ? (
          <Icon name="trophy" size={icon.sm} tone="warning" />
        ) : (
          <Text weight="semibold" color={set.type === 'normal' ? 'text' : set.type === 'warmup' ? 'warning' : 'danger'}>
            {label}
          </Text>
        )}
      </Pressable>
      <Pressable
        style={({ pressed }) => ({ flex: 1, minHeight: touch.min, justifyContent: 'center', opacity: pressed ? motion.pressedOpacity : 1 })}
        onPress={() => prev && onChange({ weightKg: prev.weight_kg, reps: prev.reps })}
        accessibilityLabel={prev ? `Previous ${prevText}. Tap to copy` : 'No previous set'}>
        <Text size="sm" color="textSecondary" numberOfLines={1}>
          {prevText}
        </Text>
      </Pressable>
      <NumberCell
        width={SET_COLS.weight}
        value={w}
        done={set.done}
        accessibilityLabel={`Weight in ${unit}`}
        placeholder={prev ? trimNumber(weightToDisplay(prev.weight_kg, unit), 1) : '0'}
        onChangeText={(t) => {
          setW(t);
          const n = parseDecimal(t);
          onChange({ weightKg: n === null ? null : weightFromDisplay(n, unit) });
        }}
      />
      <NumberCell
        width={SET_COLS.reps}
        decimal={false}
        value={r}
        done={set.done}
        accessibilityLabel="Reps"
        placeholder={prev ? String(prev.reps) : '0'}
        onChangeText={(t) => {
          setR(t);
          const n = parseInt(t, 10);
          onChange({ reps: Number.isFinite(n) ? n : null });
        }}
      />
      <Pressable onPress={toggle} accessibilityRole="checkbox" accessibilityState={{ checked: set.done }} accessibilityLabel="Complete set" hitSlop={spacing.xs}>
        <Animated.View style={[{ width: SET_COLS.check, height: touch.min, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' }, checkStyle]}>
          <Icon name="check" size={icon.md} color={set.done ? c.onAccent : c.textMuted} strokeWidth={2.5} />
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}
