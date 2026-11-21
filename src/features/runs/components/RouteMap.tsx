import { Camera, GeoJSONSource, Layer, Map } from '@maplibre/maplibre-react-native';
import { useMemo } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { radius, useTheme } from '@/theme';
import { MAP_STYLE_URL } from '../config';
import { bounds, type GeoPoint } from '../logic/geo';

type Props = {
  /** Route points (one line per segment). */
  segments: GeoPoint[][];
  /** Live mode: follow this position. */
  follow?: GeoPoint | null;
  style?: StyleProp<ViewStyle>;
  interactive?: boolean;
};

/** MapLibre map (OpenFreeMap "liberty" style) with the route as a line. */
export function RouteMap({ segments, follow, style, interactive = true }: Props) {
  const { c } = useTheme();
  const lines = useMemo<GeoJSON.FeatureCollection>(
    () => ({
      type: 'FeatureCollection',
      features: segments
        .filter((s) => s.length > 1)
        .map((s) => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: s.map((p) => [p.lng, p.lat]) } })),
    }),
    [segments],
  );
  const all = useMemo(() => segments.flat(), [segments]);
  const first = all[0];
  const last = all[all.length - 1];
  const markers = useMemo<GeoJSON.FeatureCollection>(
    () => ({
      type: 'FeatureCollection',
      features: [
        ...(first && !follow ? [{ type: 'Feature' as const, properties: { kind: 'start' }, geometry: { type: 'Point' as const, coordinates: [first.lng, first.lat] } }] : []),
        ...(follow
          ? [{ type: 'Feature' as const, properties: { kind: 'me' }, geometry: { type: 'Point' as const, coordinates: [follow.lng, follow.lat] } }]
          : last
            ? [{ type: 'Feature' as const, properties: { kind: 'end' }, geometry: { type: 'Point' as const, coordinates: [last.lng, last.lat] } }]
            : []),
      ],
    }),
    [first, last, follow],
  );
  const b = follow ? null : bounds(all);

  return (
    <View style={[{ overflow: 'hidden', borderRadius: radius.md, backgroundColor: c.surfaceRaised }, style]}>
      <Map
        style={{ flex: 1 }}
        mapStyle={MAP_STYLE_URL}
        logo={false}
        attribution
        compass={false}
        dragPan={interactive}
        androidView="texture"
      >
        {follow ? (
          <Camera center={[follow.lng, follow.lat]} zoom={16} duration={600} />
        ) : b ? (
          <Camera bounds={b} padding={{ top: 24, right: 24, bottom: 24, left: 24 }} duration={0} />
        ) : null}
        <GeoJSONSource id="route" data={lines}>
          <Layer type="line" id="route-casing" layout={{ 'line-cap': 'round', 'line-join': 'round' }} paint={{ 'line-color': c.bg, 'line-width': 8, 'line-opacity': 0.6 }} />
          <Layer type="line" id="route-line" layout={{ 'line-cap': 'round', 'line-join': 'round' }} paint={{ 'line-color': c.routeLine, 'line-width': 5 }} />
        </GeoJSONSource>
        <GeoJSONSource id="markers" data={markers}>
          <Layer
            type="circle"
            id="marker-circles"
            paint={{
              'circle-radius': 7,
              'circle-color': ['match', ['get', 'kind'], 'start', c.success, 'end', c.danger, c.workouts],
              'circle-stroke-width': 3,
              'circle-stroke-color': c.white,
            }}
          />
        </GeoJSONSource>
      </Map>
    </View>
  );
}
