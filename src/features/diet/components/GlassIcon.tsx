import Svg, { Path, Rect } from 'react-native-svg';

import { useTheme } from '@/theme';

/** Small (short tumbler) or large (tall glass) water icon, half filled. */
export function GlassIcon({ size = 'small', height = 26 }: { size?: 'small' | 'large'; height?: number }) {
  const { c } = useTheme();
  const tall = size === 'large';
  const w = tall ? height * 0.62 : height * 0.78;
  const h = tall ? height : height * 0.72;
  const top = height - h;
  // tapered glass: wider top, narrower base
  const inset = w * 0.14;
  const outline = `M1.5,${top + 1.5} L${w - 1.5},${top + 1.5} L${w - inset},${height - 1.5} L${inset},${height - 1.5} Z`;
  const fillTop = top + h * 0.42;
  const k = (fillTop - top) / h;
  const fill = `M${1.5 + (inset - 1.5) * k + 1},${fillTop} L${w - 1.5 - (inset - 1.5) * k - 1},${fillTop} L${w - inset - 0.5},${height - 2} L${inset + 0.5},${height - 2} Z`;
  return (
    <Svg width={w} height={height}>
      <Path d={fill} fill={c.water} fillOpacity={0.85} />
      <Path d={outline} fill="none" stroke={c.water} strokeWidth={1.8} strokeLinejoin="round" />
      {tall ? <Rect x={w * 0.3} y={top + 4} width={1.5} height={h * 0.25} rx={0.75} fill={c.water} fillOpacity={0.5} /> : null}
    </Svg>
  );
}
