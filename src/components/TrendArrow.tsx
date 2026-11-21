import { View } from 'react-native';

import { icon as iconSize, useTheme, type ColorTokens } from '@/theme';
import { Icon } from './Icon';

/** Arrow pointing up / down / flat for a change value. `good` = which direction is good. */
export function TrendArrow({ delta, good = 'down', size = iconSize.sm, epsilon = 0.05 }: { delta: number | null; good?: 'up' | 'down' | 'none'; size?: number; epsilon?: number }) {
  const { c } = useTheme();
  const dirn = delta === null || Math.abs(delta) < epsilon ? 0 : delta > 0 ? 1 : -1;
  const color: keyof ColorTokens = dirn === 0 || good === 'none' ? 'textSecondary' : (dirn < 0) === (good === 'down') ? 'success' : 'warning';
  return (
    <View style={{ transform: [{ rotate: dirn === 0 ? '0deg' : dirn > 0 ? '-45deg' : '45deg' }] }}>
      <Icon name="arrow-right" size={size} color={c[color]} />
    </View>
  );
}
