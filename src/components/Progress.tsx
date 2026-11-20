import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { radius, spacing, useTheme, type ColorTokens } from '@/theme';
import { Text } from './Text';

/** Horizontal progress bar; turns `danger` when over 100%. */
export function ProgressBar({ value, max, color = 'accent', height = 8 }: { value: number; max: number; color?: keyof ColorTokens; height?: number }) {
  const { c } = useTheme();
  const pct = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const over = max > 0 && value > max * 1.05;
  return (
    <View style={{ height, borderRadius: radius.pill, backgroundColor: c.surfaceRaised, overflow: 'hidden' }}>
      <View style={{ width: `${pct * 100}%`, height, borderRadius: radius.pill, backgroundColor: over ? c.danger : c[color] }} />
    </View>
  );
}

/** Circular progress ring with centered content. */
export function Ring({
  value,
  max,
  size = 120,
  stroke = 12,
  color = 'accent',
  children,
}: {
  value: number;
  max: number;
  size?: number;
  stroke?: number;
  color?: keyof ColorTokens;
  children?: React.ReactNode;
}) {
  const { c } = useTheme();
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const pct = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const over = max > 0 && value > max * 1.05;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={c.surfaceRaised} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={over ? c.danger : c[color]}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${circ} ${circ}`}
          strokeDashoffset={circ * (1 - pct)}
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

/** Labeled macro bar: "Protein 92 / 150 g". */
export function MacroBar({ label, value, target, color, unit = 'g' }: { label: string; value: number; target: number; color: keyof ColorTokens; unit?: string }) {
  return (
    <View style={{ gap: spacing.xs }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text size="sm" weight="semibold" color={color}>
          {label}
        </Text>
        <Text size="sm" color="textSecondary" tabular>
          {Math.round(value)} / {Math.round(target)} {unit}
        </Text>
      </View>
      <ProgressBar value={value} max={target} color={color} />
    </View>
  );
}
