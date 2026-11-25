import { useState } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Svg, { Line, Rect, Text as SvgText } from 'react-native-svg';

import { font, useTheme, type ColorTokens } from '@/theme';
import { useSvgFont, useWidth } from './chartHooks';
import { t } from '@/lib/i18n';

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
