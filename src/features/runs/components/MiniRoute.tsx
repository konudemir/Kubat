import { useMemo } from 'react';
import Svg, { Path } from 'react-native-svg';

import { radius, useTheme } from '@/theme';
import { decodePolyline } from '../logic/geo';

/** Lightweight SVG route preview from an encoded polyline (history list). */
export function MiniRoute({ polyline, size = 64 }: { polyline: string; size?: number }) {
  const { c } = useTheme();
  const d = useMemo(() => {
    const pts = decodePolyline(polyline);
    if (pts.length < 2) return '';
    const lats = pts.map((p) => p.lat);
    const lngs = pts.map((p) => p.lng);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    const kx = Math.cos((((minLat + maxLat) / 2) * Math.PI) / 180);
    const w = (maxLng - minLng) * kx || 1e-6;
    const h = maxLat - minLat || 1e-6;
    const scale = (size - 8) / Math.max(w, h);
    const ox = (size - w * scale) / 2;
    const oy = (size - h * scale) / 2;
    return pts.map((p, i) => `${i ? 'L' : 'M'}${(ox + (p.lng - minLng) * kx * scale).toFixed(1)},${(oy + (maxLat - p.lat) * scale).toFixed(1)}`).join(' ');
  }, [polyline, size]);
  return (
    <Svg width={size} height={size} style={{ backgroundColor: c.surfaceRaised, borderRadius: radius.sm }}>
      {d ? <Path d={d} stroke={c.routeLine} strokeWidth={2.5} fill="none" strokeLinejoin="round" strokeLinecap="round" /> : null}
    </Svg>
  );
}
