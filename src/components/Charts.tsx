/**
 * SVG charts (react-native-svg). Pure JS, themed by tokens.
 * Chosen over a chart library to avoid extra native peer deps and keep
 * full control of colors (see CLAUDE.md "Decisions").
 * Smooth monotone curves, hairline grid, tap/drag tooltip. No gradients.
 */
import { useTabSwipeGesture } from '@/features/navigation/TabSwipe';
import { useMemo, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';

import { monotonePath, nearestIndex, niceRange } from '@/lib/chart';
import { font, radius, spacing, useTheme, type ColorTokens } from '@/theme';
import { FONT_FAMILY, useFontsReady } from '@/theme/fonts';
import { Text } from './Text';
import { t } from '@/lib/i18n';

export type Point = { x: number; y: number };

function useWidth(initial = 300) {
  const [w, setW] = useState(initial);
  return { w, onLayout: (e: LayoutChangeEvent) => setW(Math.max(100, e.nativeEvent.layout.width)) };
}


/** Inter for SVG labels once loaded. */
function useSvgFont(): string | undefined {
  return useFontsReady((s) => s.ready) ? FONT_FAMILY.medium : undefined;
}

/** Vertical event marker on a LineChart (e.g. "Creatine" start). */
export type ChartMarker = { x: number; label: string; color?: keyof ColorTokens };

export type LineSeries = { points: Point[]; color: keyof ColorTokens; dots?: boolean; width?: number; dashed?: boolean; fill?: boolean; smooth?: boolean; /** false = dots only */ line?: boolean };

/**
 * Line chart: one or more series sharing axes. `x` values are arbitrary
 * numbers (e.g. timestamps), rendered proportionally. Tap or drag to see a
 * value tooltip for `tooltipSeries` (default: first series).
 */
export function LineChart({
  series,
  height = 180,
  formatY = (v) => String(Math.round(v)),
  formatX,
  formatTooltip,
  tooltipSeries = 0,
  emptyText,
  markers,
}: {
  markers?: ChartMarker[];
  series: LineSeries[];
  height?: number;
  formatY?: (v: number) => string;
  formatX?: (v: number) => string;
  formatTooltip?: (p: Point) => string;
  tooltipSeries?: number;
  emptyText?: string;
}) {
  const { c } = useTheme();
  const ff = useSvgFont();
  const { w, onLayout } = useWidth();
  const [sel, setSel] = useState<number | null>(null);
  const all = series.flatMap((s) => s.points);
  const padL = 36;
  const padR = 10;
  const padB = formatX ? 22 : 8;
  const padT = 30;
  const xs = all.map((p) => p.x);
  const ys = all.map((p) => p.y);
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
  const [y0, y1] = niceRange(Math.min(...ys), Math.max(...ys));
  const sx = (x: number) => padL + ((x - x0) / (x1 - x0 || 1)) * (w - padL - padR);
  const sy = (y: number) => padT + (1 - (y - y0) / (y1 - y0 || 1)) * (height - padT - padB);
  const tipPts = useMemo(() => [...(series[tooltipSeries]?.points ?? [])].sort((a, b) => a.x - b.x), [series, tooltipSeries]);

  const pick = (px: number) => {
    if (!tipPts.length) return;
    const xVal = x0 + ((px - padL) / (w - padL - padR || 1)) * (x1 - x0);
    setSel(nearestIndex(tipPts.map((p) => p.x), xVal));
  };
  const pan = Gesture.Pan()
    .runOnJS(true)
    .activeOffsetX([-6, 6])
    .failOffsetY([-14, 14])
    .onBegin((e) => pick(e.x))
    .onUpdate((e) => pick(e.x))
    .onFinalize(() => setSel(null));
  const tap = Gesture.Tap()
    .runOnJS(true)
    .onEnd((e) => pick(e.x));
  const tabSwipe = useTabSwipeGesture();
  // Scrubbing a chart wins over swiping to the next tab.
  const gesture = Gesture.Race(tabSwipe ? pan.blocksExternalGesture(tabSwipe) : pan, tap);

  if (all.length < 2) {
    return (
      <View onLayout={onLayout} style={{ height, alignItems: 'center', justifyContent: 'center' }}>
        <Text color="textMuted" size="sm">
          {emptyText ?? t('Not enough data yet')}
        </Text>
      </View>
    );
  }
  const ticks = [y0 + (y1 - y0) * 0.15, (y0 + y1) / 2, y1 - (y1 - y0) * 0.15];
  const selPt = sel !== null ? tipPts[sel] : null;
  const tipColor = c[series[tooltipSeries]?.color ?? 'accent'];
  const tipText = selPt ? (formatTooltip ? formatTooltip(selPt) : `${formatY(selPt.y)}${formatX ? ` · ${formatX(selPt.x)}` : ''}`) : '';
  const tipW = Math.max(60, tipText.length * 6.6 + 16);
  const tipX = selPt ? Math.min(Math.max(sx(selPt.x) - tipW / 2, 0), w - tipW) : 0;
  return (
    <GestureDetector gesture={gesture}>
      <View onLayout={onLayout} collapsable={false}>
        <Svg width={w} height={height}>
          {ticks.map((tv, i) => (
            <Line key={i} x1={padL} x2={w - padR} y1={sy(tv)} y2={sy(tv)} stroke={c.border} strokeWidth={StyleSheet.hairlineWidth * 2} />
          ))}
          {ticks.map((tv, i) => (
            <SvgText fontFamily={ff} key={`l${i}`} x={padL - 6} y={sy(tv) + 4} fontSize={font.xs} fill={c.textMuted} textAnchor="end">
              {formatY(tv)}
            </SvgText>
          ))}
          {formatX ? (
            <>
              <SvgText fontFamily={ff} x={padL} y={height - 5} fontSize={font.xs} fill={c.textMuted}>
                {formatX(x0)}
              </SvgText>
              <SvgText fontFamily={ff} x={w - padR} y={height - 5} fontSize={font.xs} fill={c.textMuted} textAnchor="end">
                {formatX(x1)}
              </SvgText>
            </>
          ) : null}
          {series.map((s, i) => {
            if (!s.points.length) return null;
            const pts = [...s.points].sort((a, b) => a.x - b.x).map((p) => ({ x: sx(p.x), y: sy(p.y) }));
            const d = s.smooth === false ? pts.map((p, j) => `${j ? 'L' : 'M'}${p.x},${p.y}`).join(' ') : monotonePath(pts);
            const base = height - padB;
            return (
              <G key={i}>
                {s.fill && pts.length > 1 ? <Path d={`${d} L${pts[pts.length - 1].x},${base} L${pts[0].x},${base} Z`} fill={c[s.color]} fillOpacity={0.06} /> : null}
                {s.line === false ? null : <Path d={d} stroke={c[s.color]} strokeWidth={s.width ?? 2} fill="none" strokeLinejoin="round" strokeLinecap="round" strokeDasharray={s.dashed ? '6 4' : undefined} />}
              </G>
            );
          })}
          {(markers ?? [])
            .filter((m) => m.x >= x0 && m.x <= x1)
            .map((m, i) => {
              const mx = sx(m.x);
              const col = c[m.color ?? 'textSecondary'];
              const right = mx > w - 80;
              return (
                <G key={`m${i}`}>
                  <Line x1={mx} x2={mx} y1={padT - 6} y2={height - padB} stroke={col} strokeWidth={1} strokeDasharray="3 3" />
                  <SvgText fontFamily={ff} x={right ? mx - 4 : mx + 4} y={padT - 8} fontSize={font.xs} fill={col} textAnchor={right ? 'end' : 'start'}>
                    {m.label}
                  </SvgText>
                </G>
              );
            })}
          {series.map((s, i) =>
            s.dots ? s.points.map((p, j) => <Circle key={`${i}-${j}`} cx={sx(p.x)} cy={sy(p.y)} r={2.5} fill={c[s.color]} />) : null,
          )}
          {selPt ? (
            <>
              <Line x1={sx(selPt.x)} x2={sx(selPt.x)} y1={padT - 4} y2={height - padB} stroke={c.textMuted} strokeWidth={1} />
              <Circle cx={sx(selPt.x)} cy={sy(selPt.y)} r={6} fill={c.surface} stroke={tipColor} strokeWidth={3} />
              <Rect x={tipX} y={0} width={tipW} height={22} rx={radius.sm} fill={c.text} />
              <SvgText fontFamily={ff} x={tipX + tipW / 2} y={15} fontSize={font.xs} fontWeight="600" fill={c.bg} textAnchor="middle">
                {tipText}
              </SvgText>
            </>
          ) : null}
        </Svg>
      </View>
    </GestureDetector>
  );
}

/** Tiny trend line (no axes), last point marked. */
export function Sparkline({ values, width = 96, height = 36, color = 'accent' }: { values: number[]; width?: number; height?: number; color?: keyof ColorTokens }) {
  const { c } = useTheme();
  if (values.length < 2) return <View style={{ width, height }} />;
  const [lo, hi] = niceRange(Math.min(...values), Math.max(...values), 0.15);
  const pts = values.map((v, i) => ({ x: 2 + (i / (values.length - 1)) * (width - 4), y: 2 + (1 - (v - lo) / (hi - lo || 1)) * (height - 4) }));
  const d = monotonePath(pts);
  const last = pts[pts.length - 1];
  return (
    <Svg width={width} height={height}>
      <Path d={d} stroke={c[color]} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx={last.x} cy={last.y} r={3} fill={c[color]} />
    </Svg>
  );
}

/**
 * Vertical bar chart with rounded bars, labels, optional target line; tap a bar to see its value.
 * `value: null` = nothing logged: drawn as a short muted dash on the baseline (a gap, never a 0 bar).
 * `muted` = drawn as a faint outlined bar (e.g. a day answered "not a full day of eating").
 */
export function BarChart({
  bars,
  height = 160,
  color = 'accent',
  target,
  formatValue = (v) => String(Math.round(v)),
  showValues = 'auto',
}: {
  bars: { label: string; value: number | null; highlight?: boolean; muted?: boolean }[];
  height?: number;
  color?: keyof ColorTokens;
  target?: number;
  formatValue?: (v: number) => string;
  showValues?: 'auto' | 'always' | 'never';
}) {
  const { c } = useTheme();
  const ff = useSvgFont();
  const { w, onLayout } = useWidth();
  const [sel, setSel] = useState<number | null>(null);
  const max = Math.max(1, target ?? 0, ...bars.map((b) => b.value ?? 0)) * 1.18;
  const padB = 20;
  const gap = bars.length > 10 ? 4 : 8;
  const bw = bars.length ? (w - gap * (bars.length - 1)) / bars.length : 0;
  const sy = (v: number) => (1 - v / max) * (height - padB);
  const valuesOn = showValues === 'always' || (showValues === 'auto' && bars.length <= 8);
  const tap = Gesture.Tap()
    .runOnJS(true)
    .onEnd((e) => {
      const i = Math.floor(e.x / (bw + gap));
      setSel((s) => (i >= 0 && i < bars.length && s !== i ? i : null));
    });
  const labelEvery = bars.length > 14 ? Math.ceil(bars.length / 6) : 1;
  // the last bar always gets a label: skip a regular one that would collide with it
  const labelAt = (i: number) => i === bars.length - 1 || (i % labelEvery === 0 && bars.length - 1 - i >= Math.ceil(labelEvery / 2) + (labelEvery > 1 ? 1 : 0));
  return (
    <GestureDetector gesture={tap}>
      <View onLayout={onLayout} collapsable={false}>
        <Svg width={w} height={height}>
          {bars.map((b, i) => {
            const x = i * (bw + gap);
            if (b.value === null) {
              // not logged: a short muted dash on the baseline
              const dash = Math.min(bw, 10);
              return <Rect key={i} x={x + (bw - dash) / 2} y={height - padB - 2} width={dash} height={2} rx={1} fill={c.border} />;
            }
            const y = sy(b.value);
            const h = Math.max(b.value > 0 ? 3 : 0, height - padB - y);
            const on = !b.muted && (b.highlight || sel === i);
            const r = Math.min(bw / 2, 6);
            if (b.muted) {
              return <Rect key={i} x={x + 0.75} y={height - padB - h + 0.75} width={Math.max(0, bw - 1.5)} height={Math.max(0, h - 1.5)} rx={r} fill={c.transparent} stroke={c.border} strokeWidth={1.5} strokeDasharray="3 3" />;
            }
            return <Rect key={i} x={x} y={height - padB - h} width={bw} height={h} rx={r} fill={on ? c[color] : c.surfaceRaised} />;
          })}
          {target ? <Line x1={0} x2={w} y1={sy(target)} y2={sy(target)} stroke={c.warning} strokeWidth={1.5} strokeDasharray="5 4" /> : null}
          {bars.map((b, i) =>
            labelAt(i) ? (
              <SvgText
                fontFamily={ff}
                key={`tv${i}`}
                x={i === 0 && bars.length > 7 ? 0 : i === bars.length - 1 && bars.length > 7 ? w : i * (bw + gap) + bw / 2}
                y={height - 5}
                fontSize={font.xs}
                fill={c.textSecondary}
                textAnchor={i === 0 && bars.length > 7 ? 'start' : i === bars.length - 1 && bars.length > 7 ? 'end' : 'middle'}>
                {b.label}
              </SvgText>
            ) : null,
          )}
          {sel !== null && bars[sel] && bars[sel].value === null ? (
            <SvgText fontFamily={ff} x={Math.min(Math.max(sel * (bw + gap) + bw / 2, 32), w - 32)} y={height - padB - 8} fontSize={font.xs} fill={c.textMuted} textAnchor="middle">
              {t('not logged')}
            </SvgText>
          ) : null}
          {bars.map((b, i) =>
            b.value !== null && b.value > 0 && (valuesOn || sel === i) ? (
              <SvgText fontFamily={ff} key={`v${i}`} x={i * (bw + gap) + bw / 2} y={sy(b.value) - 5} fontSize={sel === i ? 11 : 9} fontWeight={sel === i ? '700' : '400'} fill={sel === i ? c.text : c.textMuted} textAnchor="middle">
                {formatValue(b.value)}
              </SvgText>
            ) : null,
          )}
        </Svg>
      </View>
    </GestureDetector>
  );
}

export function Legend({ items }: { items: { label: string; color: keyof ColorTokens }[] }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: spacing.lg, flexWrap: 'wrap' }}>
      {items.map((i) => (
        <View key={i.label} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
          <View style={{ width: 10, height: 10, borderRadius: radius.pill, backgroundColor: c[i.color] }} />
          <Text size="xs" color="textSecondary">
            {i.label}
          </Text>
        </View>
      ))}
    </View>
  );
}
