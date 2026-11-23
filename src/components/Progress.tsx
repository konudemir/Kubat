import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import Animated, { Easing, interpolateColor, useAnimatedProps, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { haptic } from '@/lib/haptics';
import { icon as iconSize, motion, radius, spacing, useTheme, type ColorTokens } from '@/theme';
import { Icon } from './Icon';
import { Text } from './Text';
import { t } from '@/lib/i18n';

const ACircle = Animated.createAnimatedComponent(Circle);
const EASE = Easing.out(Easing.cubic);
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
/** Past this share of the target a value counts as "over". */
const OVER = 1.05;

/** Thin progress bar; eases to its value, turns `warning` when over the target. */
export function ProgressBar({ value, max, color = 'accent', height = spacing.xs + 2, track = 'surfaceRaised' }: { value: number; max: number; color?: keyof ColorTokens; height?: number; track?: keyof ColorTokens }) {
  const { c } = useTheme();
  const pct = max > 0 ? clamp01(value / max) : 0;
  const over = max > 0 && value > max * OVER;
  const p = useSharedValue(pct);
  useEffect(() => {
    p.value = withTiming(pct, { duration: motion.base, easing: EASE });
  }, [pct, p]);
  const fill = useAnimatedStyle(() => ({ width: `${p.value * 100}%` }));
  return (
    <View style={{ height, borderRadius: radius.pill, backgroundColor: c[track], overflow: 'hidden' }}>
      <Animated.View style={[{ height, borderRadius: radius.pill, backgroundColor: over ? c.warning : c[color] }, fill]} />
    </View>
  );
}

/**
 * Circular progress ring with centered content. Eases between values and
 * fades to `overColor` past 105 %. Reaching the target during the session
 * gives a success haptic (`celebrate`) — no glow, no pulse.
 */
export function Ring({
  value,
  max,
  size = 120,
  stroke = spacing.md,
  color = 'accent',
  overColor = 'warning',
  celebrate = false,
  children,
}: {
  value: number;
  max: number;
  size?: number;
  stroke?: number;
  color?: keyof ColorTokens;
  overColor?: keyof ColorTokens;
  celebrate?: boolean;
  children?: React.ReactNode;
}) {
  const { c } = useTheme();
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const pct = max > 0 ? clamp01(value / max) : 0;
  const over = max > 0 && value > max * OVER;
  const hit = max > 0 && value >= max * 0.98 && !over;
  const p = useSharedValue(0);
  const o = useSharedValue(over ? 1 : 0);
  const wasHit = useRef(hit);
  useEffect(() => {
    p.value = withTiming(pct, { duration: 600, easing: EASE });
  }, [pct, p]);
  useEffect(() => {
    o.value = withTiming(over ? 1 : 0, { duration: motion.base });
  }, [over, o]);
  useEffect(() => {
    if (celebrate && hit && !wasHit.current) haptic.success();
    wasHit.current = hit;
  }, [hit, celebrate]);
  const from = c[color];
  const to = c[overColor];
  const props = useAnimatedProps(() => ({
    strokeDashoffset: circ * (1 - p.value),
    stroke: interpolateColor(o.value, [0, 1], [from, to]) as string,
  }));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={c.surfaceRaised} strokeWidth={stroke} fill="none" />
        <ACircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${circ} ${circ}`}
          animatedProps={props}
          strokeLinecap="round"
          rotation={-90}
          originX={size / 2}
          originY={size / 2}
        />
      </Svg>
      {children}
    </View>
  );
}

/** Macro row: name, "92 / 150 g" (or "58 g left"), thin bar in the macro's data color. */
export function MacroBar({ label, value, target, color, unit = 'g', mode = 'of', badge }: { label: string; value: number; target: number; color: keyof ColorTokens; unit?: string; mode?: 'of' | 'left'; badge?: boolean }) {
  const { c } = useTheme();
  const left = Math.round(target - value);
  const reached = !!badge && target > 0 && value >= target * 0.98;
  const was = useRef(reached);
  useEffect(() => {
    if (reached && !was.current) haptic.tap();
    was.current = reached;
  }, [reached]);
  return (
    <View style={{ gap: spacing.xs }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, flexShrink: 1 }}>
          <Text size="sm" weight="medium" numberOfLines={1}>
            {label}
          </Text>
          {reached ? <Icon name="check" size={iconSize.sm} color={c[color]} /> : null}
        </View>
        {mode === 'left' ? (
          <Text size="xs" color="textSecondary">
            <Text size="sm" weight="semibold" color={left < 0 ? 'warning' : 'text'}>
              {Math.abs(left)}
            </Text>
            {` ${unit} ${left < 0 ? t('over') : t('left')}`}
          </Text>
        ) : (
          <Text size="xs" color="textSecondary">
            <Text size="sm" weight="semibold">
              {Math.round(value)}
            </Text>
            {` / ${Math.round(target)} ${unit}`}
          </Text>
        )}
      </View>
      <ProgressBar value={value} max={target} color={color} />
    </View>
  );
}
