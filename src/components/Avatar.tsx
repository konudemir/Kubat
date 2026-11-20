import { View } from 'react-native';

import { radius, useTheme } from '@/theme';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

/** Initials circle with a cyan ring. */
export function Avatar({ initials, size = 40, onPress, ring = true }: { initials: string; size?: number; onPress?: () => void; ring?: boolean }) {
  const { c } = useTheme();
  const body = (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius.pill,
        backgroundColor: c.accentSoft,
        borderWidth: ring ? Math.max(2, size / 22) : 0,
        borderColor: c.accent,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Text weight="bold" color="accent" style={{ fontSize: size * 0.38 }} numberOfLines={1}>
        {initials}
      </Text>
    </View>
  );
  if (!onPress) return body;
  return (
    <PressableScale onPress={onPress} haptics accessibilityRole="button" accessibilityLabel="Open profile" scaleTo={0.92}>
      {body}
    </PressableScale>
  );
}
