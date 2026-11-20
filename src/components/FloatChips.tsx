import { useEffect } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { useFloatChips } from '@/lib/floatChip';
import { radius, spacing, tabBar, useTheme } from '@/theme';
import { Text } from './Text';

function FloatingChip({ id, text }: { id: number; text: string }) {
  const { c } = useTheme();
  const { height } = useWindowDimensions();
  const done = useFloatChips((s) => s.done);
  const t = useSharedValue(0);
  const s = useSharedValue(0.6);
  useEffect(() => {
    s.value = withSequence(withSpring(1.1, { damping: 8 }), withSpring(1));
    t.value = withTiming(1, { duration: 1400, easing: Easing.out(Easing.cubic) }, (fin) => {
      if (fin) scheduleOnRN(done, id);
    });
  }, [t, s, done, id]);
  const rise = height * 0.45;
  const style = useAnimatedStyle(() => ({
    opacity: t.value < 0.7 ? 1 : 1 - (t.value - 0.7) / 0.3,
    transform: [{ translateY: -rise * t.value }, { scale: s.value * (1 - 0.25 * t.value) }],
  }));
  return (
    <Animated.View style={[{ position: 'absolute', alignSelf: 'center', bottom: 0 }, style]}>
      <View style={{ paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: radius.pill, backgroundColor: c.accent }}>
        <Text weight="heavy" color="onAccent">
          {text}
        </Text>
      </View>
    </Animated.View>
  );
}

/** Mount once (root layout). */
export function FloatChipHost() {
  const insets = useSafeAreaInsets();
  const chips = useFloatChips((s) => s.chips);
  if (!chips.length) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: insets.bottom + tabBar.inset + tabBar.height + spacing.xxxl, height: 1 }}>
      {chips.map((ch) => (
        <FloatingChip key={ch.id} id={ch.id} text={ch.text} />
      ))}
    </View>
  );
}
