import Svg, { Circle, Line } from 'react-native-svg';

import { useTheme } from '@/theme';
import { frameShapes, GROUND, VIEW_H, VIEW_W, type Frame } from './skeleton';

/** One exercise frame as SVG (own artwork, theme colors): a solid mannequin, far limbs lighter. */
export function ExerciseFigure({ frame, width, box }: { frame: Frame; width: number; box?: [number, number, number, number] }) {
  const { c } = useTheme();
  const tone = { body: c.text, far: c.textMuted, gear: c.textSecondary, cable: c.border, hub: c.surfaceRaised, gap: c.surfaceRaised } as const;
  return (
    <Svg width={width} height={(width * VIEW_H) / VIEW_W} viewBox={(box ?? [0, 0, VIEW_W, VIEW_H]).join(' ')}>
      {box ? <Line x1={box[0]} y1={GROUND + 3} x2={box[0] + box[2]} y2={GROUND + 3} stroke={tone.cable} strokeWidth={1.5} /> : null}
      {frameShapes(frame).map((s, i) =>
        s.type === 'line' ? (
          <Line key={i} x1={s.from[0]} y1={s.from[1]} x2={s.to[0]} y2={s.to[1]} stroke={tone[s.tone]} strokeWidth={s.width} strokeLinecap="round" />
        ) : (
          <Circle key={i} cx={s.at[0]} cy={s.at[1]} r={s.r} fill={s.fill ? tone[s.tone] : 'none'} stroke={s.tone === 'hub' ? tone.hub : tone[s.tone]} strokeWidth={s.fill ? 0 : 2} />
        ),
      )}
    </Svg>
  );
}
