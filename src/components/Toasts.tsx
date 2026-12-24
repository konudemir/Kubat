import { Icon } from './Icon';
import { View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useActiveWorkout } from '@/features/workouts/state/active';
import { useToasts } from '@/lib/toast';
import { control, icon as iconSize, motion, radius, spacing, tabBar, useTheme, useWide } from '@/theme';
import { Text } from './Text';
import { Pressable } from './Pressable';

/** Renders toasts (mount once in the root layout): pill cards above the floating tab bar. */
export function ToastHost() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { toasts, dismiss } = useToasts();
  const workout = useActiveWorkout((st) => !!st.workout);
  // Wide (desktop web): no bottom bar, the sidebar holds the workout bar.
  const wide = useWide();
  if (!toasts.length) return null;
  return (
    <View
      pointerEvents="box-none"
      style={{ position: 'absolute', left: 0, right: 0, bottom: wide ? insets.bottom + spacing.xl : insets.bottom + tabBar.inset + tabBar.height + spacing.md + (workout ? tabBar.workoutBar + spacing.sm : 0), alignItems: 'center', gap: spacing.sm }}>
      {toasts.map((tv) => {
        const tint = tv.kind === 'error' ? c.danger : tv.kind === 'success' ? c.success : c.bg;
        const icon = tv.kind === 'error' ? 'alert' : tv.kind === 'success' ? 'check-circle' : 'info';
        return (
          <Animated.View key={tv.id} entering={FadeInDown.duration(motion.base)} exiting={FadeOutDown.duration(motion.fast)} layout={LinearTransition.duration(motion.fast)} style={{ maxWidth: '92%' }}>
            <Pressable
              onPress={() => dismiss(tv.id)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.sm,
                backgroundColor: c.text,
                borderRadius: radius.md,
                minHeight: control.md,
                paddingVertical: spacing.sm,
                paddingLeft: spacing.md,
                paddingRight: tv.action ? spacing.xs : spacing.lg,
              }}>
              <Icon name={icon} size={iconSize.md} color={tint} />
              <Text size="sm" weight="medium" color="bg" style={{ flexShrink: 1 }}>
                {tv.message}
              </Text>
              {tv.action ? (
                <Pressable
                  onPress={() => {
                    tv.action?.onPress();
                    dismiss(tv.id);
                  }}
                  hitSlop={8}
                  style={{ paddingHorizontal: spacing.md, paddingVertical: spacing.xs }}>
                  <Text size="sm" weight="bold" color="bg" style={{ textDecorationLine: 'underline' }}>
                    {tv.action.label}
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
