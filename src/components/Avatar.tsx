import { View } from 'react-native';

import { radius, useTheme } from '@/theme';
import { PressableScale } from './PressableScale';
import { Text } from './Text';
import { t } from '@/lib/i18n';

/** Initials on a neutral circle. */
export function Avatar({ initials, size = 40, onPress }: { initials: string; size?: number; onPress?: () => void; ring?: boolean }) {
  const { c } = useTheme();
  const body = (
    <View style={{ width: size, height: size, borderRadius: radius.pill, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
      <Text weight="semibold" color="accent" size={size >= 72 ? 'xl' : size >= 40 ? 'md' : 'sm'} numberOfLines={1} maxFontSizeMultiplier={1}>
        {initials}
      </Text>
    </View>
  );
  if (!onPress) return body;
  return (
    <PressableScale onPress={onPress} haptics accessibilityRole="button" accessibilityLabel={t('Open profile')}>
      {body}
    </PressableScale>
  );
}
