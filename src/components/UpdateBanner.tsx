import { Ionicons } from '@expo/vector-icons';
import { Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { applyUpdate, useUpdateState } from '@/lib/updates';
import { radius, spacing, useTheme } from '@/theme';
import { Text } from './Text';

/** "Update ready — tap to restart" banner (shown when an OTA update was downloaded). */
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
        borderRadius: radius.pill,
        paddingVertical: spacing.sm,
        paddingHorizontal: spacing.lg,
        elevation: 8,
      }}>
      <Ionicons name="cloud-download-outline" size={18} color={c.onAccent} />
      <Text weight="semibold" color="onAccent" size="sm">
        Update ready — tap to restart
      </Text>
    </Pressable>
  );
}
