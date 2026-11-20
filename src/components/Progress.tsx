import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import Animated, { Easing, interpolateColor, useAnimatedProps, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming, ZoomIn } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { haptic } from '@/lib/haptics';
import { motion, radius, spacing, useTheme, type ColorTokens } from '@/theme';
import { Text } from './Text';

const ACircle = Animated.createAnimatedComponent(Circle);

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** Horizontal progress bar that springs to its value; turns `danger` when over 105%. */
export function ProgressBar({ value, max, color = 'accent', height = 8, track = 'surfaceRaised' }: { value: number; max: number; color?: keyof ColorTokens; height?: number; track?: keyof ColorTokens }) {
  const { c } = useTheme();
  const pct = max > 0 ? clamp01(value / max) : 0;
  const over = max > 0 && value > max * 1.05;
  const p = useSharedValue(0);
  const o = useSharedValue(over ? 1 : 0);
  useEffect(() => {
    p.value = withSpring(pct, motion.springSoft);
  }, [pct, p]);
  useEffect(() => {
    o.value = withTiming(over ? 1 : 0, { duration: 500 });
  }, [over, o]);
  const base = c[color];
  const warn = c.danger;
  const fill = useAnimatedStyle(() => ({ width: `${p.value * 100}%`, backgroundColor: interpolateColor(o.value, [0, 1], [base, warn]) }));
  return (
    <View style={{ height, borderRadius: radius.pill, backgroundColor: c[track], overflow: 'hidden' }}>
      <Animated.View style={[{ height, borderRadius: radius.pill }, fill]} />
    </View>
  );
}

/**
 * Circular progress ring with centered content. Animates between values;
 * the color fades smoothly to `overColor` past 105 %, and reaching the target
 * during the session gives a soft glow pulse + success haptic (`celebrate`).
 */
export function Ring({
  value,
  max,
  size = 120,
  stroke = 12,
  color = 'accent',
  overColor = 'danger',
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
  const over = max > 0 && value > max * 1.05;
  const hit = max > 0 && value >= max * 0.98 && !over;
  const p = useSharedValue(0);
  const o = useSharedValue(over ? 1 : 0);
  const glow = useSharedValue(0);
  const wasHit = useRef(hit);
  useEffect(() => {
    p.value = withTiming(pct, { duration: 900, easing: Easing.out(Easing.cubic) });
  }, [pct, p]);
  useEffect(() => {
    o.value = withTiming(over ? 1 : 0, { duration: 700 });
  }, [over, o]);
  useEffect(() => {
    if (celebrate && hit && !wasHit.current) {
      glow.value = withSequence(withTiming(0, { duration: 650 }), withTiming(0.7, { duration: 260 }), withTiming(0, { duration: 1100 }));
      const t = setTimeout(() => haptic.success(), 700);
      wasHit.current = hit;
      return () => clearTimeout(t);
    }
    wasHit.current = hit;
    return undefined;
  }, [hit, celebrate, glow]);
  const from = c[color];
  const to = c[overColor];
  const props = useAnimatedProps(() => ({
    strokeDashoffset: circ * (1 - p.value),
    stroke: interpolateColor(o.value, [0, 1], [from, to]) as string,
  }));
  const glowProps = useAnimatedProps(() => ({ strokeOpacity: glow.value, strokeWidth: stroke + 10 * glow.value }));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={c.surfaceRaised} strokeWidth={stroke} fill="none" />
        {celebrate ? <ACircle cx={size / 2} cy={size / 2} r={r} stroke={c.glow} fill="none" animatedProps={glowProps} /> : null}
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

/** Labeled macro bar: "Protein  92 / 150 g" or "58 g left". `badge` pops a check when the goal is reached. */
export function MacroBar({ label, value, target, color, unit = 'g', mode = 'of', badge }: { label: string; value: number; target: number; color: keyof ColorTokens; unit?: string; mode?: 'of' | 'left'; badge?: boolean }) {
  const { c } = useTheme();
  const left = Math.round(target - value);
  const reached = badge && target > 0 && value >= target * 0.98;
  const was = useRef(reached);
  useEffect(() => {
    if (reached && !was.current) haptic.tap();
    was.current = reached;
  }, [reached]);
  return (
    <View style={{ gap: spacing.xs + 2 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text size="sm" weight="semibold">
            {label}
          </Text>
          {reached ? (
            <Animated.View entering={ZoomIn.springify().damping(9)} style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: c[color], alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="checkmark" size={11} color={c.onAccent} />
            </Animated.View>
          ) : null}
        </View>
        {mode === 'left' ? (
          <Text size="xs" color={left < 0 ? 'warning' : 'textSecondary'} tabular>
            <Text size="sm" weight="bold" tabular color={left < 0 ? 'warning' : 'text'}>
              {Math.abs(left)}
            </Text>
            {` ${unit} ${left < 0 ? 'over' : 'left'}`}
          </Text>
        ) : (
          <Text size="sm" color="textSecondary" tabular>
            {Math.round(value)} / {Math.round(target)} {unit}
          </Text>
        )}
      </View>
      <ProgressBar value={value} max={target} color={color} height={6} />
    </View>
  );
}
