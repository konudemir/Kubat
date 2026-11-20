import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useToasts } from '@/lib/toast';
import { radius, spacing, useTheme } from '@/theme';
import { Text } from './Text';

/** Renders toasts (mount once in the root layout). */
export function ToastHost() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { toasts, dismiss } = useToasts();
  if (!toasts.length) return null;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: insets.bottom + 72, alignItems: 'center', gap: spacing.sm }}>
      {toasts.map((t) => (
        <Pressable
          key={t.id}
          onPress={() => dismiss(t.id)}
          style={{
            maxWidth: '90%',
            backgroundColor: c.surfaceRaised,
            borderLeftWidth: 4,
            borderLeftColor: t.kind === 'error' ? c.danger : t.kind === 'success' ? c.success : c.accent,
            borderRadius: radius.md,
            paddingVertical: spacing.md,
            paddingHorizontal: spacing.lg,
            elevation: 6,
          }}>
          <Text size="sm">{t.message}</Text>
        </Pressable>
      ))}
    </View>
  );
}
