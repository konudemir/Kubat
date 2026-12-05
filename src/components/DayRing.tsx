import Svg, { Path } from 'react-native-svg';

import { useTheme, type ColorTokens } from '@/theme';
import { RING_ARCS } from './ringArcs';

/** One arc of a day ring: `hit` = solid + thick; otherwise thin with `opacity` (0 = empty track). */
export type RingArc = { color: keyof ColorTokens; opacity: number; hit: boolean } | null;
/**
 * Top third = workout; bottom-left third = calories, bottom-right third = protein. With `split` the top
 * third is a workout arc (left 2/9 of the circle) + a core-workout arc (right 1/9).
 */
export type RingSpec = { top: RingArc; core?: RingArc; left: RingArc; right: RingArc; split?: boolean };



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
  const keys = spec.split ? (['top', 'core', 'left', 'right'] as const) : (['top', 'left', 'right'] as const);
  return (
    <Svg width={size} height={size} pointerEvents="none">
      {keys.map((k) => {
        const a = spec[k] ?? null;
        const [from, to] = RING_ARCS[k === 'top' && !spec.split ? 'whole' : k];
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
