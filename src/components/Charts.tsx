/**
 * Small SVG charts (react-native-svg). Pure JS, themed by tokens.
 * Chosen over a chart library to avoid extra native peer deps and keep
 * full control of colors (see CLAUDE.md "Decisions").
 */
import { useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';

import { spacing, useTheme, type ColorTokens } from '@/theme';
import { Text } from './Text';

export type Point = { x: number; y: number };

function useWidth(initial = 300) {
  const [w, setW] = useState(initial);
  return { w, onLayout: (e: LayoutChangeEvent) => setW(Math.max(100, e.nativeEvent.layout.width)) };
}

function niceRange(min: number, max: number): [number, number] {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [0, 1];
  if (min === max) return [min - 1, max + 1];
  const pad = (max - min) * 0.1;
  return [min - pad, max + pad];
}

/**
 * Line chart: one or two series sharing axes.
 * `points` x values are arbitrary numbers (e.g. timestamps), rendered proportionally.
 */
export function LineChart({
  series,
  height = 180,
  formatY = (v) => String(Math.round(v)),
  formatX,
  emptyText = 'Not enough data yet',
}: {
  series: { points: Point[]; color: keyof ColorTokens; dots?: boolean; width?: number; dashed?: boolean }[];
  height?: number;
  formatY?: (v: number) => string;
  formatX?: (v: number) => string;
  emptyText?: string;
}) {
  const { c } = useTheme();
  const { w, onLayout } = useWidth();
  const all = series.flatMap((s) => s.points);
  if (all.length < 2) {
    return (
      <View onLayout={onLayout} style={{ height, alignItems: 'center', justifyContent: 'center' }}>
        <Text color="textMuted">{emptyText}</Text>
      </View>
    );
  }
  const padL = 40;
  const padB = formatX ? 20 : 6;
  const padT = 8;
  const xs = all.map((p) => p.x);
  const ys = all.map((p) => p.y);
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
  const [y0, y1] = niceRange(Math.min(...ys), Math.max(...ys));
  const sx = (x: number) => padL + ((x - x0) / (x1 - x0 || 1)) * (w - padL - 8);
  const sy = (y: number) => padT + (1 - (y - y0) / (y1 - y0 || 1)) * (height - padT - padB);
  const ticks = [y0 + (y1 - y0) * 0.1, (y0 + y1) / 2, y1 - (y1 - y0) * 0.1];
  return (
    <View onLayout={onLayout}>
      <Svg width={w} height={height}>
        {ticks.map((t, i) => (
          <Line key={i} x1={padL} x2={w - 8} y1={sy(t)} y2={sy(t)} stroke={c.border} strokeWidth={1} strokeDasharray="4 4" />
        ))}
        {ticks.map((t, i) => (
          <SvgText key={`l${i}`} x={padL - 6} y={sy(t) + 4} fontSize={10} fill={c.textMuted} textAnchor="end">
            {formatY(t)}
          </SvgText>
        ))}
        {formatX ? (
          <>
            <SvgText x={padL} y={height - 4} fontSize={10} fill={c.textMuted}>
              {formatX(x0)}
            </SvgText>
            <SvgText x={w - 8} y={height - 4} fontSize={10} fill={c.textMuted} textAnchor="end">
              {formatX(x1)}
            </SvgText>
          </>
        ) : null}
        {series.map((s, i) => {
          if (!s.points.length) return null;
          const pts = [...s.points].sort((a, b) => a.x - b.x);
          const d = pts.map((p, j) => `${j ? 'L' : 'M'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(' ');
          return (
            <Path key={i} d={d} stroke={c[s.color]} strokeWidth={s.width ?? 2.5} fill="none" strokeLinejoin="round" strokeLinecap="round" strokeDasharray={s.dashed ? '6 4' : undefined} />
          );
        })}
        {series.map((s, i) =>
          s.dots ? s.points.map((p, j) => <Circle key={`${i}-${j}`} cx={sx(p.x)} cy={sy(p.y)} r={3} fill={c[s.color]} />) : null,
        )}
      </Svg>
    </View>
  );
}

/** Vertical bar chart with labels under each bar. Optional target line. */
export function BarChart({
  bars,
  height = 160,
  color = 'accent',
  target,
  formatValue = (v) => String(Math.round(v)),
}: {
  bars: { label: string; value: number; highlight?: boolean }[];
  height?: number;
  color?: keyof ColorTokens;
  target?: number;
  formatValue?: (v: number) => string;
}) {
  const { c } = useTheme();
  const { w, onLayout } = useWidth();
  const max = Math.max(1, target ?? 0, ...bars.map((b) => b.value)) * 1.15;
  const padB = 18;
  const gap = 6;
  const bw = bars.length ? (w - gap * (bars.length - 1)) / bars.length : 0;
  const sy = (v: number) => (1 - v / max) * (height - padB);
  return (
    <View onLayout={onLayout}>
      <Svg width={w} height={height}>
        {bars.map((b, i) => {
          const x = i * (bw + gap);
          const y = sy(b.value);
          return (
            <Rect key={i} x={x} y={y} width={bw} height={Math.max(0, height - padB - y)} rx={4} fill={b.highlight ? c[color] : c.surfaceRaised} stroke={c[color]} strokeWidth={b.highlight ? 0 : 1} />
          );
        })}
        {target ? <Line x1={0} x2={w} y1={sy(target)} y2={sy(target)} stroke={c.warning} strokeWidth={1.5} strokeDasharray="5 4" /> : null}
        {bars.map((b, i) => (
          <SvgText key={`t${i}`} x={i * (bw + gap) + bw / 2} y={height - 4} fontSize={10} fill={c.textSecondary} textAnchor="middle">
            {b.label}
          </SvgText>
        ))}
        {bars.map((b, i) =>
          b.value > 0 ? (
            <SvgText key={`v${i}`} x={i * (bw + gap) + bw / 2} y={sy(b.value) - 4} fontSize={9} fill={c.textMuted} textAnchor="middle">
              {formatValue(b.value)}
            </SvgText>
          ) : null,
        )}
      </Svg>
    </View>
  );
}

export function Legend({ items }: { items: { label: string; color: keyof ColorTokens }[] }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: spacing.lg, flexWrap: 'wrap' }}>
      {items.map((i) => (
        <View key={i.label} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c[i.color] }} />
          <Text size="xs" color="textSecondary">
            {i.label}
          </Text>
        </View>
      ))}
    </View>
  );
}
