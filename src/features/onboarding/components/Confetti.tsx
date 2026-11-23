import { useEffect, useMemo } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { useTheme, type ColorTokens } from '@/theme';

const COLORS: (keyof ColorTokens)[] = ['accent', 'protein', 'carbs', 'fat', 'water', 'success'];

type P = { x: number; y: number; r: number; color: keyof ColorTokens; w: number; h: number; delay: number };

function Piece({ p, originX, originY }: { p: P; originX: number; originY: number }) {
  const { c } = useTheme();
  const tv = useSharedValue(0);
  useEffect(() => {
    tv.value = withDelay(p.delay, withTiming(1, { duration: 1500, easing: Easing.out(Easing.quad) }));
  }, [tv, p.delay]);
  const style = useAnimatedStyle(() => {
    const k = tv.value;
    return {
      opacity: k < 0.75 ? 1 : 1 - (k - 0.75) / 0.25,
      transform: [{ translateX: p.x * k }, { translateY: p.y * k + 380 * k * k }, { rotate: `${p.r * k}deg` }],
    };
  });
  return <Animated.View style={[{ position: 'absolute', left: originX, top: originY, width: p.w, height: p.h, borderRadius: 2, backgroundColor: c[p.color] }, style]} />;
}

/** One-shot confetti burst (reanimated views, no native module). Skipped with reduce motion. */
export function Confetti({ originY = 260, count = 36 }: { originY?: number; count?: number }) {
  const { width } = useWindowDimensions();
  const reduce = useReducedMotion();
  const pieces = useMemo<P[]>(
    () =>
      Array.from({ length: count }, (_, i) => {
        const a = (Math.PI * 2 * i) / count + (i % 3) * 0.2;
        const v = 120 + ((i * 37) % 140);
        return { x: Math.cos(a) * v, y: Math.sin(a) * v - 140, r: ((i * 53) % 720) - 360, color: COLORS[i % COLORS.length], w: 6 + (i % 3) * 2, h: 10 + (i % 4) * 2, delay: (i % 6) * 25 };
      }),
    [count],
  );
  if (reduce) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
      {pieces.map((p, i) => (
        <Piece key={i} p={p} originX={width / 2} originY={originY} />
      ))}
    </View>
  );
}
