import { router } from 'expo-router';
import { View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { Icon, PressableScale, Text } from '@/components';
import { ElapsedTimer } from '@/features/workouts/components/Timers';
import { useActiveWorkout } from '@/features/workouts/state/active';
import { haptic } from '@/lib/haptics';
import { icon, motion, radius, spacing, tabBar, useTheme } from '@/theme';
import { t } from '@/lib/i18n';

/** The minimized in-progress workout, docked above the tab bar. Tap to resume. */
export function WorkoutMiniBar() {
  const { c } = useTheme();
  const workout = useActiveWorkout((s) => s.workout);
  const rest = useActiveWorkout((s) => s.rest);
  if (!workout) return null;
  return (
    <Animated.View entering={FadeIn.duration(motion.base)} exiting={FadeOut.duration(motion.fast)}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={t('Resume {name}', { name: workout.name })}
        onPress={() => {
          haptic.tap();
          router.push('/workout/active');
        }}
        style={{
          height: tabBar.workoutBar,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
          paddingHorizontal: spacing.lg,
          borderRadius: radius.lg,
          backgroundColor: c.tabBar,
        }}>
        <View style={{ width: spacing.sm, height: spacing.sm, borderRadius: radius.pill, backgroundColor: c.workouts }} />
        <View style={{ flex: 1 }}>
          <Text size="sm" weight="semibold" numberOfLines={1}>
            {workout.name}
          </Text>
          <Text size="xs" color="textSecondary" numberOfLines={1}>
            {workout.editing ? t('Editing · tap to finish') : rest ? t('Resting') : t('In progress')}
          </Text>
        </View>
        {workout.durationOverride ? null : <ElapsedTimer since={workout.startedAt} size="md" />}
        <Icon name="chevron-up" size={icon.md} tone="textSecondary" />
      </PressableScale>
    </Animated.View>
  );
}
