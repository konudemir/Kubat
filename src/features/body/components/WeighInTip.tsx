import { View } from 'react-native';

import { Icon, Text } from '@/components';
import { icon, radius, spacing, useTheme } from '@/theme';

import { WEIGH_IN_TIP } from '@/features/reminders/copy';
import { t } from '@/lib/i18n';

export { WEIGH_IN_TIP };

/** Weigh-in guidance (weight logging screen + onboarding). */
export function WeighInTip({ compact }: { compact?: boolean }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start', padding: compact ? 0 : spacing.md, borderRadius: radius.md, backgroundColor: compact ? c.transparent : c.surfaceRaised }}>
      <Icon name="info" size={icon.sm} tone="textSecondary" />
      <Text size="xs" color="textSecondary" style={{ flex: 1 }}>
        {t(WEIGH_IN_TIP)}
      </Text>
    </View>
  );
}
