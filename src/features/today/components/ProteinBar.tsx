import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Label, Text } from '@/components';
import { proteinScaleMax, proteinStatus, type ProteinRange } from '@/features/diet/logic/proteinRange';
import { t } from '@/lib/i18n';
import { trimNumber } from '@/lib/units';
import { motion, radius, spacing, useTheme } from '@/theme';

const EASE = Easing.out(Easing.cubic);
const pctOf = (v: number, max: number) => `${Math.min(100, Math.max(0, (v / max) * 100))}%` as const;

/**
 * Protein gets its own row: the bar shows the personal range as a tinted band
 * (e.g. 1.6–2.2 g/kg), the daily goal as a tick, and what's eaten as the fill —
 * so you can see how much more you can still use. The goal itself is unchanged.
 */
export function ProteinBar({ eaten, goal, range }: { eaten: number; goal: number; range: ProteinRange | null }) {
  const { c } = useTheme();
  const max = proteinScaleMax(eaten, range, goal);
  const fillPct = Math.min(1, Math.max(0, eaten / max));
  const p = useSharedValue(fillPct);
  useEffect(() => {
    p.value = withTiming(fillPct, { duration: motion.base, easing: EASE });
  }, [fillPct, p]);
  const fill = useAnimatedStyle(() => ({ width: `${p.value * 100}%` }));

  const g = Math.round(eaten);
  const toGoal = Math.round(goal - eaten);
  const height = spacing.sm + 2;
  return (
    <View style={{ gap: spacing.xs }} accessible accessibilityLabel={`${t('Protein')} ${g} / ${Math.round(goal)} g`}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: spacing.sm }}>
        <View style={{ flexShrink: 1 }}>
          <Label numberOfLines={1}>{t('Protein')}</Label>
          <Text size="xs" color="textSecondary" numberOfLines={1}>
            <Text size="md" weight="semibold">
              {g}
            </Text>
            {` / ${Math.round(goal)} g`}
          </Text>
        </View>
        <Text size="xs" weight="medium" color={toGoal > 0 ? 'textSecondary' : 'success'} numberOfLines={1}>
          {goal > 0 ? (toGoal > 0 ? t('{n} g to goal', { n: toGoal }) : t('Goal reached')) : ''}
        </Text>
      </View>
      <View style={{ height: height + spacing.xs, justifyContent: 'center' }}>
        <View style={{ height, borderRadius: radius.pill, backgroundColor: c.surface, overflow: 'hidden' }}>
          {range ? (
            <View
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: pctOf(range.min, max),
                width: pctOf(range.max - range.min, max),
                backgroundColor: c.protein,
                opacity: 0.3,
              }}
            />
          ) : null}
          <Animated.View style={[{ height, borderRadius: radius.pill, backgroundColor: c.protein }, fill]} />
        </View>
        {goal > 0 ? (
          <View
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: pctOf(goal, max),
              width: 2,
              marginLeft: -1,
              borderRadius: radius.pill,
              backgroundColor: c.text,
            }}
          />
        ) : null}
      </View>
      {range ? <RangeLine eaten={eaten} range={range} /> : null}
    </View>
  );
}

function RangeLine({ eaten, range }: { eaten: number; range: ProteinRange }) {
  const s = proteinStatus(eaten, range);
  const span = t('Your range {min}–{max} g', { min: range.min, max: range.max });
  const perKg = t('{min}–{max} g/kg', { min: trimNumber(range.perKg.min), max: trimNumber(range.perKg.max) });
  const text =
    s.kind === 'below'
      ? t('{n} g to reach it · up to {more} g more is useful', { n: s.toMin, more: s.toMax })
      : s.kind === 'in'
        ? s.room > 0
          ? t('In range · up to {n} g more is useful', { n: s.room })
          : t('Top of your range')
        : t('Above your range · more adds little');
  return (
    <Text size="xs" color="textSecondary" numberOfLines={2}>
      <Text size="xs" weight="semibold" color={s.kind === 'in' ? 'success' : 'textSecondary'}>
        {span}
      </Text>
      {` (${perKg}) · ${text}`}
    </Text>
  );
}
