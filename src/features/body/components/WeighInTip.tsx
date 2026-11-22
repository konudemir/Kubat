import { View } from 'react-native';

import { Icon, Text } from '@/components';
import { icon, radius, spacing, useTheme } from '@/theme';

export const WEIGH_IN_TIP = 'Weigh yourself every day at the same time, ideally in the morning after the bathroom, before eating or drinking.';

/** Weigh-in guidance (weight logging screen + onboarding). */
export function WeighInTip({ compact }: { compact?: boolean }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start', padding: compact ? 0 : spacing.md, borderRadius: radius.md, backgroundColor: compact ? c.transparent : c.surfaceRaised }}>
      <Icon name="info" size={icon.sm} tone="textSecondary" />
      <Text size="xs" color="textSecondary" style={{ flex: 1 }}>
        {WEIGH_IN_TIP}
      </Text>
    </View>
  );
}
