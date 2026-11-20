import { Ionicons } from '@expo/vector-icons';
import { useEffect } from 'react';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { useTheme, type ColorTokens } from '@/theme';

/** Arrow that springs to point up / down / flat for a change value. `good` = which direction is good. */
export function TrendArrow({ delta, good = 'down', size = 18, epsilon = 0.05 }: { delta: number | null; good?: 'up' | 'down' | 'none'; size?: number; epsilon?: number }) {
  const { c } = useTheme();
  const dirn = delta === null || Math.abs(delta) < epsilon ? 0 : delta > 0 ? 1 : -1;
  const rot = useSharedValue(0);
  useEffect(() => {
    rot.value = withSpring(dirn === 0 ? 0 : dirn > 0 ? -45 : 45, { damping: 9, stiffness: 160 });
  }, [dirn, rot]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${rot.value}deg` }] }));
  const color: keyof ColorTokens = dirn === 0 || good === 'none' ? 'textSecondary' : (dirn < 0) === (good === 'down') ? 'success' : 'warning';
  return (
    <Animated.View style={style}>
      <Ionicons name="arrow-forward" size={size} color={c[color]} />
    </Animated.View>
  );
}
