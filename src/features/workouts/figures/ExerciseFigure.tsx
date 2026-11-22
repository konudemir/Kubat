import Svg, { Circle, Line } from 'react-native-svg';

import { useTheme } from '@/theme';
import { frameShapes, VIEW_H, VIEW_W, type Frame } from './skeleton';

/** One exercise frame as SVG (own artwork, theme colors). */
export function ExerciseFigure({ frame, width }: { frame: Frame; width: number }) {
  const { c } = useTheme();
  const tone = { body: c.text, far: c.textMuted, gear: c.textSecondary, cable: c.border, hub: c.surface } as const;
  return (
    <Svg width={width} height={(width * VIEW_H) / VIEW_W} viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}>
      {frameShapes(frame).map((s, i) =>
        s.type === 'line' ? (
          <Line key={i} x1={s.from[0]} y1={s.from[1]} x2={s.to[0]} y2={s.to[1]} stroke={tone[s.tone]} strokeWidth={s.width} strokeLinecap="round" />
        ) : (
          <Circle key={i} cx={s.at[0]} cy={s.at[1]} r={s.r} fill={s.fill ? tone[s.tone] : 'none'} stroke={s.tone === 'hub' ? tone.hub : tone[s.tone]} strokeWidth={2} />
        ),
      )}
    </Svg>
  );
}
