import { useId } from 'react';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import bull from '@assets/brand/bull.json';
import { brandColors as C } from '@/theme';

/**
 * "Kubat the Bull" — the app icon as an in-app mark (sign-in, onboarding, About).
 * A rounded gradient tile like the launcher icon. Same geometry as the icon
 * (assets/brand/bull.json); colors from `brandColors` in tokens.ts.
 */
export function BullMark({ size = 72 }: { size?: number }) {
  const gid = `bull-g-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return (
    <Svg width={size} height={size} viewBox="0 0 108 108" accessibilityLabel="Kubat">
      <BullTile gid={gid} />
    </Svg>
  );
}

/** The bull tile as SVG elements (108 × 108 units) to place inside another <Svg> (e.g. the share card). */
export function BullTile({ gid }: { gid: string }) {
  const [cx, cy] = bull.center;
  return (
    <G>
      <Defs>
        <LinearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={C.from} />
          <Stop offset="1" stopColor={C.to} />
        </LinearGradient>
      </Defs>
      <Rect width={108} height={108} rx={24} fill={`url(#${gid})`} />
      <G transform={`translate(54 56) translate(${-cx} ${-cy})`}>
        {bull.horns.map((d) => (
          <Path key={d} d={d} fill="none" stroke={C.cream} strokeWidth={bull.hornWidth} strokeLinecap="round" />
        ))}
        {bull.ears.map((e) => (
          <Ellipse key={`e${e.cx}`} cx={e.cx} cy={e.cy} rx={e.rx} ry={e.ry} fill={C.cream} transform={`rotate(${e.rot} ${e.cx} ${e.cy})`} />
        ))}
        {bull.earsInner.map((e) => (
          <Ellipse key={`i${e.cx}`} cx={e.cx} cy={e.cy} rx={e.rx} ry={e.ry} fill={C.muzzle} transform={`rotate(${e.rot} ${e.cx} ${e.cy})`} />
        ))}
        <Path d={bull.face} fill={C.cream} />
        <Ellipse cx={bull.muzzle.cx} cy={bull.muzzle.cy} rx={bull.muzzle.rx} ry={bull.muzzle.ry} fill={C.muzzle} />
        {[...bull.nostrils, ...bull.eyes].map((c) => (
          <Circle key={`${c.cx}-${c.cy}`} cx={c.cx} cy={c.cy} r={c.r} fill={C.ink} />
        ))}
      </G>
    </G>
  );
}
