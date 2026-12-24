import { useMemo } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Icon, Text } from '@/components';
import { haptic } from '@/lib/haptics';
import { t } from '@/lib/i18n';
import { icon, motion, radius, spacing, useTheme } from '@/theme';
import { exerciseDisplayName, useExerciseLibrary } from '../exercises';
import { neighbourOption, slotOptions } from '../logic/alternatives';
import { useActiveWorkout } from '../state/active';
import { useRestPrefs } from '../state/restPrefs';
import type { ActiveExercise } from '../types';
import { Pressable } from '@/components/Pressable';

const SWIPE = 70;

/** Options of a live slot (exercise + alternatives) and a function to show a neighbour. */
export function useSlot(ex: ActiveExercise) {
  const alts = useRestPrefs((s) => s.altsByExercise);
  const { byId } = useExerciseLibrary();
  const options = useMemo(() => slotOptions(ex, alts), [ex, alts]);
  const nameOf = (id: string) => byId.get(id)?.name ?? ex.stash?.[id]?.name ?? exerciseDisplayName(id, id);
  const go = (dir: 1 | -1) => {
    const to = neighbourOption(options, ex.exerciseId, dir);
    if (!to) return;
    haptic.select();
    useActiveWorkout.getState().switchExercise(ex.id, { id: to, name: nameOf(to), tracking: byId.get(to)?.tracking ?? ex.stash?.[to]?.tracking });
  };
  return { options, index: Math.max(0, options.indexOf(ex.exerciseId)), nameOf, go };
}

/**
 * Live workout: swipe an exercise card sideways to switch to one of its alternatives
 * (left = next, right = previous; wraps). Each alternative keeps its own sets.
 */
export function ExerciseSwitcher({ ex, children }: { ex: ActiveExercise; children: React.ReactNode }) {
  const { options, go } = useSlot(ex);
  const x = useSharedValue(0);
  const enabled = options.length > 1;
  const switchTo = (dir: 1 | -1) => {
    go(dir);
    x.set(dir * 48);
    x.set(withTiming(0, { duration: motion.base }));
  };
  const pan = Gesture.Pan()
    .enabled(enabled)
    .activeOffsetX([-20, 20])
    .failOffsetY([-12, 12])
    .onUpdate((e) => {
      x.set(e.translationX * 0.5);
    })
    .onEnd((e) => {
      if (e.translationX < -SWIPE || e.velocityX < -900) scheduleOnRN(switchTo, 1);
      else if (e.translationX > SWIPE || e.velocityX > 900) scheduleOnRN(switchTo, -1);
      else x.set(withTiming(0, { duration: motion.fast }));
    });
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }], opacity: 1 - Math.min(0.4, Math.abs(x.value) / 300) }));
  if (!enabled) return <>{children}</>;
  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={style}>{children}</Animated.View>
    </GestureDetector>
  );
}

/** Under the exercise name: dots + the neighbours' names, tappable (also for desktop / accessibility). */
export function AlternativeIndicator({ ex }: { ex: ActiveExercise }) {
  const { c } = useTheme();
  const { options, index, nameOf, go } = useSlot(ex);
  if (options.length < 2) return null;
  const next = options[(index + 1) % options.length];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
      <Pressable onPress={() => go(-1)} accessibilityRole="button" accessibilityLabel={t('Previous alternative')} hitSlop={spacing.sm}>
        <Icon name="chevron-left" size={icon.sm} tone="textSecondary" />
      </Pressable>
      <View style={{ flexDirection: 'row', gap: spacing.xs }}>
        {options.map((id, i) => (
          <View key={id} style={{ width: spacing.xs + 2, height: spacing.xs + 2, borderRadius: radius.pill, backgroundColor: i === index ? c.workouts : c.border }} />
        ))}
      </View>
      <Pressable onPress={() => go(1)} accessibilityRole="button" accessibilityLabel={t('Next alternative')} hitSlop={spacing.sm} style={{ flexDirection: 'row', alignItems: 'center', flexShrink: 1 }}>
        <Text size="xs" color="textSecondary" numberOfLines={1} style={{ flexShrink: 1 }}>
          {t('Swipe for {name}', { name: nameOf(next) })}
        </Text>
        <Icon name="chevron-right" size={icon.sm} tone="textSecondary" />
      </Pressable>
    </View>
  );
}
