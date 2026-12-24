import { memo, useMemo } from 'react';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/theme';
import { figurePaths } from './paths';
import { GROUND, VIEW_H, VIEW_W, type Frame } from './skeleton';

/** One exercise frame as SVG (own artwork, theme colors): a solid mannequin, far limbs lighter. */
export const ExerciseFigure = memo(ExerciseFigureView);

function ExerciseFigureView({ frame, width, box }: { frame: Frame; width: number; box?: [number, number, number, number] }) {
  const { c } = useTheme();
  const tone = { body: c.text, far: c.textMuted, gear: c.textSecondary, cable: c.border, hub: c.surfaceRaised, gap: c.surfaceRaised } as const;
  const paths = useMemo(() => figurePaths(frame), [frame]);
  return (
    <Svg width={width} height={(width * VIEW_H) / VIEW_W} viewBox={(box ?? [0, 0, VIEW_W, VIEW_H]).join(' ')}>
      {box ? <Path d={`M${box[0]} ${GROUND + 3}h${box[2]}`} stroke={tone.cable} strokeWidth={1.5} /> : null}
      {paths.map((p, i) => (
        <Path key={i} d={p.d} fill={tone[p.tone]} />
      ))}
    </Svg>
  );
}
