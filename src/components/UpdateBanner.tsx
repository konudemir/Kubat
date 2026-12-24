import { Icon } from './Icon';
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { applyUpdate, useUpdateState } from '@/lib/updates';
import { control, icon, radius, spacing, useTheme } from '@/theme';
import { Text } from './Text';
import { t } from '@/lib/i18n';
import { Pressable } from './Pressable';

/** "Update ready · tap to restart" banner (shown when an OTA update was downloaded). */
export function UpdateBanner() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const status = useUpdateState((s) => s.status);
  if (status !== 'ready') return null;
  return (
    <Pressable
      onPress={applyUpdate}
      accessibilityRole="button"
      style={{
        position: 'absolute',
        top: insets.top + spacing.sm,
        left: spacing.lg,
        right: spacing.lg,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        backgroundColor: c.accent,
        borderRadius: radius.md,
        minHeight: control.md,
        paddingHorizontal: spacing.lg,
      }}>
      <Icon name="cloud-download" size={icon.md} color={c.onAccent} />
      <Text weight="semibold" color="onAccent" size="sm">
        {Platform.OS === 'web' ? t('Update ready · click to reload') : t('Update ready · tap to restart')}
      </Text>
    </Pressable>
  );
}
