import Svg, { Path } from 'react-native-svg';

import { useTheme, type ColorTokens } from '@/theme';

/** One arc of a day ring: `hit` = solid + thick; otherwise thin with `opacity` (0 = empty track). */
export type RingArc = { color: keyof ColorTokens; opacity: number; hit: boolean } | null;
/** Three arcs: top half, bottom-left quarter, bottom-right quarter. */
export type RingSpec = { top: RingArc; left: RingArc; right: RingArc };

/** Half the gap between arcs, in degrees. */
const GAP = 7;
/** Arcs in degrees, 0 = 12 o'clock, clockwise. */
const ARCS = {
  top: [-90 + GAP, 90 - GAP],
  right: [90 + GAP, 180 - GAP],
  left: [180 + GAP, 270 - GAP],
} as const;

function arcPath(cx: number, r: number, from: number, to: number): string {
  const pt = (deg: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return `${(cx + r * Math.cos(a)).toFixed(2)} ${(cx + r * Math.sin(a)).toFixed(2)}`;
  };
  const large = to - from > 180 ? 1 : 0;
  return `M ${pt(from)} A ${r} ${r} 0 ${large} 1 ${pt(to)}`;
}

/**
 * The calendar day ring (react-native-svg). Every arc has a faint track; a "close"
 * arc tints it, a hit arc is drawn solid and thicker so it can't be mistaken.
 */
export function DayRing({ spec, size, stroke }: { spec: RingSpec; size: number; stroke?: number }) {
  const { c } = useTheme();
  const thick = stroke ?? Math.max(3, Math.round(size / 9));
  const thin = Math.max(1.5, thick / 2);
  const cx = size / 2;
  const r = cx - thick / 2;
  const keys = ['top', 'left', 'right'] as const;
  return (
    <Svg width={size} height={size} pointerEvents="none">
      {keys.map((k) => {
        const a = spec[k];
        const [from, to] = ARCS[k];
        const d = arcPath(cx, r, from, to);
        return [
          <Path key={`${k}t`} d={d} stroke={c.border} strokeWidth={thin} fill="none" />,
          a && a.opacity > 0 ? (
            <Path key={`${k}a`} d={d} stroke={c[a.color]} strokeOpacity={a.hit ? 1 : a.opacity} strokeWidth={a.hit ? thick : thin + 0.5} fill="none" />
          ) : null,
        ];
      })}
    </Svg>
  );
}
