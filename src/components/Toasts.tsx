import { Icon } from './Icon';
import { Pressable, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useActiveWorkout } from '@/features/workouts/state/active';
import { useToasts } from '@/lib/toast';
import { control, icon as iconSize, motion, radius, spacing, tabBar, useTheme } from '@/theme';
import { Text } from './Text';

/** Renders toasts (mount once in the root layout): pill cards above the floating tab bar. */
export function ToastHost() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { toasts, dismiss } = useToasts();
  const workout = useActiveWorkout((st) => !!st.workout);
  if (!toasts.length) return null;
  return (
    <View
      pointerEvents="box-none"
      style={{ position: 'absolute', left: 0, right: 0, bottom: insets.bottom + tabBar.inset + tabBar.height + spacing.md + (workout ? tabBar.workoutBar + spacing.sm : 0), alignItems: 'center', gap: spacing.sm }}>
      {toasts.map((t) => {
        const tint = t.kind === 'error' ? c.danger : t.kind === 'success' ? c.success : c.bg;
        const icon = t.kind === 'error' ? 'alert' : t.kind === 'success' ? 'check-circle' : 'info';
        return (
          <Animated.View key={t.id} entering={FadeInDown.duration(motion.base)} exiting={FadeOutDown.duration(motion.fast)} layout={LinearTransition.duration(motion.fast)} style={{ maxWidth: '92%' }}>
            <Pressable
              onPress={() => dismiss(t.id)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.sm,
                backgroundColor: c.text,
                borderRadius: radius.md,
                minHeight: control.md,
                paddingVertical: spacing.sm,
                paddingLeft: spacing.md,
                paddingRight: t.action ? spacing.xs : spacing.lg,
              }}>
              <Icon name={icon} size={iconSize.md} color={tint} />
              <Text size="sm" weight="medium" color="bg" style={{ flexShrink: 1 }}>
                {t.message}
              </Text>
              {t.action ? (
                <Pressable
                  onPress={() => {
                    t.action?.onPress();
                    dismiss(t.id);
                  }}
                  hitSlop={8}
                  style={{ paddingHorizontal: spacing.md, paddingVertical: spacing.xs }}>
                  <Text size="sm" weight="bold" color="bg" style={{ textDecorationLine: 'underline' }}>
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
