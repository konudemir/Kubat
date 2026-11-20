import { useEffect, useId, useState } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { radius, spacing, useTheme } from '@/theme';

/** Card-shaped placeholder with a light sweep moving across (AI "reading…" state). */
export function ShimmerCard({ lines = 3, height = 120 }: { lines?: number; height?: number }) {
  const { c } = useTheme();
  const id = `sh${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const [w, setW] = useState(300);
  const x = useSharedValue(-1);
  useEffect(() => {
    x.value = withRepeat(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.quad) }), -1, false);
  }, [x]);
  const sweep = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * w }] }));
  return (
    <View
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      style={{ height, borderRadius: radius.card, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, padding: spacing.lg, gap: spacing.md, overflow: 'hidden' }}>
      {Array.from({ length: lines }, (_, i) => (
        <View key={i} style={{ height: 12, width: `${85 - i * 18}%`, borderRadius: radius.pill, backgroundColor: c.surfaceRaised }} />
      ))}
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, bottom: 0, width: w * 0.6, left: 0 }, sweep]}>
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor={c.accent} stopOpacity={0} />
              <Stop offset="0.5" stopColor={c.accent} stopOpacity={0.14} />
              <Stop offset="1" stopColor={c.accent} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Rect x={0} y={0} width="100%" height="100%" fill={`url(#${id})`} />
        </Svg>
      </Animated.View>
    </View>
  );
}
