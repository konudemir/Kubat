import { Ionicons } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useToasts } from '@/lib/toast';
import { radius, spacing, tabBar, useTheme } from '@/theme';
import { Text } from './Text';

/** Renders toasts (mount once in the root layout): pill cards above the floating tab bar. */
export function ToastHost() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { toasts, dismiss } = useToasts();
  if (!toasts.length) return null;
  return (
    <View
      pointerEvents="box-none"
      style={{ position: 'absolute', left: 0, right: 0, bottom: insets.bottom + tabBar.inset + tabBar.height + spacing.md, alignItems: 'center', gap: spacing.sm }}>
      {toasts.map((t) => {
        const tint = t.kind === 'error' ? c.danger : t.kind === 'success' ? c.success : c.accent;
        const icon = t.kind === 'error' ? 'alert-circle' : t.kind === 'success' ? 'checkmark-circle' : 'information-circle';
        return (
          <Animated.View key={t.id} entering={FadeInDown.springify().damping(16)} exiting={FadeOutDown.duration(180)} layout={LinearTransition} style={{ maxWidth: '92%' }}>
            <Pressable
              onPress={() => dismiss(t.id)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.sm,
                backgroundColor: c.surfaceRaised,
                borderWidth: 1,
                borderColor: c.border,
                borderRadius: radius.pill,
                paddingVertical: spacing.sm + 2,
                paddingLeft: spacing.md,
                paddingRight: t.action ? spacing.xs : spacing.lg,
                elevation: 8,
              }}>
              <Ionicons name={icon} size={20} color={tint} />
              <Text size="sm" weight="medium" style={{ flexShrink: 1 }}>
                {t.message}
              </Text>
              {t.action ? (
                <Pressable
                  onPress={() => {
                    t.action?.onPress();
                    dismiss(t.id);
                  }}
                  hitSlop={8}
                  style={{ paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.pill, backgroundColor: c.accentSoft }}>
                  <Text size="sm" weight="bold" color="accent">
                    {t.action.label}
                  </Text>
                </Pressable>
              ) : null}
            </Pressable>
          </Animated.View>
        );
      })}
    </View>
  );
}
