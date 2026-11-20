import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedProps, useAnimatedStyle, useSharedValue, withSpring, withTiming, Easing } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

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
  useEffect(() => {
    p.value = withSpring(pct, motion.springSoft);
  }, [pct, p]);
  const fill = useAnimatedStyle(() => ({ width: `${p.value * 100}%` }));
  return (
    <View style={{ height, borderRadius: radius.pill, backgroundColor: c[track], overflow: 'hidden' }}>
      <Animated.View style={[{ height, borderRadius: radius.pill, backgroundColor: over ? c.danger : c[color] }, fill]} />
    </View>
  );
}

/** Circular progress ring with centered content; animates from 0 on mount and between values. */
export function Ring({
  value,
  max,
  size = 120,
  stroke = 12,
  color = 'accent',
  overColor = 'danger',
  children,
}: {
  value: number;
  max: number;
  size?: number;
  stroke?: number;
  color?: keyof ColorTokens;
  overColor?: keyof ColorTokens;
  children?: React.ReactNode;
}) {
  const { c } = useTheme();
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const pct = max > 0 ? clamp01(value / max) : 0;
  const over = max > 0 && value > max * 1.05;
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withTiming(pct, { duration: 900, easing: Easing.out(Easing.cubic) });
  }, [pct, p]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: circ * (1 - p.value) }));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={c.surfaceRaised} strokeWidth={stroke} fill="none" />
        <ACircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={over ? c[overColor] : c[color]}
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

/** Labeled macro bar: "Protein  92 / 150 g" or "58 g left". */
export function MacroBar({ label, value, target, color, unit = 'g', mode = 'of' }: { label: string; value: number; target: number; color: keyof ColorTokens; unit?: string; mode?: 'of' | 'left' }) {
  const left = Math.round(target - value);
  return (
    <View style={{ gap: spacing.xs + 2 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Text size="sm" weight="semibold">
          {label}
        </Text>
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
