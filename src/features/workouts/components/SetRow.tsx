import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { Easing, interpolateColor, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import { Caps, Icon, NumberCell, Text } from '@/components';
import { parseDecimal, trimNumber, weightFromDisplay, weightToDisplay, type DistanceUnit, type WeightUnit } from '@/lib/units';
import { icon, motion, radius, spacing, touch, useTheme } from '@/theme';
import { columnsFor, distanceFromText, distanceText, durationEditText, formatClock, parseDuration, setTypeTag, timeInputUnit, type SetValues } from '../logic/tracking';
import type { ActiveSet, Tracking } from '../types';
import { t } from '@/lib/i18n';
import { Pressable } from '@/components/Pressable';


/** Column widths shared by the header and every row (dp). */
export const SET_COLS = { set: 36, weight: 76, reps: 60, check: touch.min } as const;

export type PrevSet = SetValues | undefined;

type Units = { weight: WeightUnit; distance: DistanceUnit };

/** Column titles for an exercise's tracking type. */
function headers(tv: Tracking, u: Units): [string | null, string] {
  const cols = columnsFor(tv);
  const left = cols.left === 'weight' ? u.weight : cols.left === 'added' ? `+${u.weight}` : cols.left === 'distance' ? u.distance : null;
  return [left, cols.right === 'reps' ? t('Reps') : t('Time')];
}

/** `onSwitchUnit`: tapping the weight column's title switches this exercise between kg and lb. */
export function SetHeader({ tracking = 'weight_reps', units, onSwitchUnit }: { tracking?: Tracking; units: Units; onSwitchUnit?: () => void }) {
  const [left, right] = headers(tracking, units);
  const { left: leftCol } = columnsFor(tracking);
  const weighted = leftCol === 'weight' || leftCol === 'added';
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.sm }}>
      <Caps style={{ width: SET_COLS.set, textAlign: 'center' }}>{t('Set')}</Caps>
      <Caps style={{ flex: 1 }}>{t('Previous')}</Caps>
      {weighted && onSwitchUnit ? (
        <Pressable
          onPress={onSwitchUnit}
          hitSlop={spacing.sm}
          accessibilityRole="button"
          accessibilityLabel={t('Weight unit: {unit}. Tap to switch', { unit: units.weight })}
          style={({ pressed }) => ({ width: SET_COLS.weight, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, opacity: pressed ? motion.pressedOpacity : 1 })}>
          <Caps>{left ?? ''}</Caps>
          <Icon name="swap" size={icon.sm} tone="textMuted" />
        </Pressable>
      ) : (
        <Caps style={{ width: SET_COLS.weight, textAlign: 'center' }}>{left ?? ''}</Caps>
      )}
      <Caps style={{ width: SET_COLS.reps, textAlign: 'center' }}>{right}</Caps>
      <View style={{ width: SET_COLS.check, alignItems: 'center' }}>
        <Icon name="check" size={icon.sm} tone="textMuted" />
      </View>
    </View>
  );
}

/** Compact PREVIOUS text: "60 × 8", "+5 × 10", "1:30", "5.00 · 30:00". */
function prevLabel(tv: Tracking, p: SetValues, u: Units): string {
  const w = (kg: number) => trimNumber(weightToDisplay(kg, u.weight), 1);
  switch (tv) {
    case 'bodyweight':
      return `${p.weight_kg ? `+${w(p.weight_kg)} ` : ''}× ${p.reps ?? 0}`;
    case 'duration':
      return formatClock(p.duration_seconds ?? 0);
    case 'cardio':
      return [p.distance_m ? distanceText(p.distance_m, u.distance) : null, p.duration_seconds ? formatClock(p.duration_seconds) : null].filter(Boolean).join(' · ') || '—';
    default:
      return `${w(p.weight_kg ?? 0)} × ${p.reps ?? 0}`;
  }
}

/**
 * One set: SET · PREVIOUS · (weight | +weight | distance) · (reps | time) · ✓.
 * Completing fills blanks from PREVIOUS, tints the row and pops the check.
 * Tap the set number for warm-up / drop / failure or to delete it.
 */
export function SetRow({
  index,
  set,
  prev,
  units,
  tracking = 'weight_reps',
  pr,
  onChange,
  onToggle,
  onMenu,
}: {
  index: number;
  set: ActiveSet;
  prev: PrevSet;
  units: Units;
  tracking?: Tracking;
  /** This set is a new personal record. */
  pr?: boolean;
  onChange: (patch: Partial<ActiveSet>) => void;
  onToggle: () => void;
  onMenu: () => void;
}) {
  const { c } = useTheme();
  const reduce = useReducedMotion();
  const unit = units.weight;
  const cols = columnsFor(tracking);
  const plain = timeInputUnit(tracking);
  const fmtW = (kg: number | null) => (kg === null || kg === undefined ? '' : trimNumber(weightToDisplay(kg, unit), unit === 'kg' ? 2 : 1));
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

  const label = setTypeTag(set.type) || String(index + 1);
  const prevText = prev ? prevLabel(tracking, prev, units) : '—';

  const toggle = () => {
    // Fill blanks from PREVIOUS when completing a set.
    if (!set.done && prev) {
      const patch: Partial<ActiveSet> = {};
      if (cols.left === 'weight' || cols.left === 'added') {
        if (set.weightKg === null && (cols.left === 'weight' || prev.weight_kg)) patch.weightKg = prev.weight_kg ?? 0;
      }
      if (cols.left === 'distance' && (set.distanceM ?? null) === null && prev.distance_m) patch.distanceM = prev.distance_m;
      if (cols.right === 'reps' && set.reps === null) patch.reps = prev.reps ?? null;
      if (cols.right === 'time' && (set.durationSec ?? null) === null && prev.duration_seconds) patch.durationSec = prev.duration_seconds;
      if (Object.keys(patch).length) onChange(patch);
    }
    onToggle();
  };

  const copyPrev = () => {
    if (!prev) return;
    onChange({ weightKg: prev.weight_kg ?? null, reps: prev.reps ?? null, durationSec: prev.duration_seconds ?? null, distanceM: prev.distance_m ?? null });
  };

  const leftCell =
    cols.left === null ? (
      <View style={{ width: SET_COLS.weight }} />
    ) : cols.left === 'distance' ? (
      <NumberCell
        width={SET_COLS.weight}
        value={distanceText(set.distanceM, units.distance)}
        done={set.done}
        accessibilityLabel={t('Distance in {unit}', { unit: units.distance })}
        placeholder={prev?.distance_m ? distanceText(prev.distance_m, units.distance) : units.distance}
        onChangeText={(tv) => {
          const n = parseDecimal(tv);
          onChange({ distanceM: n === null ? null : distanceFromText(n, units.distance) });
        }}
      />
    ) : (
      <NumberCell
        width={SET_COLS.weight}
        value={w}
        done={set.done}
        accessibilityLabel={cols.left === 'added' ? t('Added weight in {unit}', { unit }) : t('Weight in {unit}', { unit })}
        placeholder={prev?.weight_kg ? trimNumber(weightToDisplay(prev.weight_kg, unit), 1) : cols.left === 'added' ? '+0' : '0'}
        onChangeText={(tv) => {
          setW(tv);
          const n = parseDecimal(tv);
          onChange({ weightKg: n === null ? null : weightFromDisplay(n, unit) });
        }}
      />
    );

  const rightCell =
    cols.right === 'time' ? (
      <NumberCell
        width={SET_COLS.reps}
        value={durationEditText(set.durationSec, plain)}
        display={formatClock(set.durationSec)}
        done={set.done}
        accessibilityLabel={plain === 'min' ? t('Time in minutes') : t('Time in seconds')}
        placeholder={prev?.duration_seconds ? formatClock(prev.duration_seconds) : plain}
        onChangeText={(tv) => onChange({ durationSec: parseDuration(tv, plain) })}
      />
    ) : (
      <NumberCell
        width={SET_COLS.reps}
        decimal={false}
        value={r}
        done={set.done}
        accessibilityLabel={t('Reps')}
        placeholder={prev?.reps ? String(prev.reps) : '0'}
        onChangeText={(tv) => {
          setR(tv);
          const n = parseInt(tv, 10);
          onChange({ reps: Number.isFinite(n) ? n : null });
        }}
      />
    );

  return (
    <Animated.View style={[{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: touch.large - spacing.xs, paddingHorizontal: spacing.sm, borderRadius: radius.sm }, rowStyle]}>
      <Pressable
        onPress={onMenu}
        onLongPress={onMenu}
        accessibilityRole="button"
        accessibilityLabel={t('Set {n} options', { n: label })}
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
        onPress={copyPrev}
        accessibilityLabel={prev ? `Previous ${prevText}. Tap to copy` : t('No previous set')}>
        <Text size="sm" color="textSecondary" numberOfLines={1}>
          {prevText}
        </Text>
      </Pressable>
      {leftCell}
      {rightCell}
      <Pressable onPress={toggle} accessibilityRole="checkbox" accessibilityState={{ checked: set.done }} accessibilityLabel={t('Complete set')} hitSlop={spacing.xs}>
        <Animated.View style={[{ width: SET_COLS.check, height: touch.min, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' }, checkStyle]}>
          <Icon name="check" size={icon.md} color={set.done ? c.onAccent : c.textMuted} strokeWidth={2.5} />
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}
