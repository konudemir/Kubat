import { useEffect, useState } from 'react';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useTabSwipeGesture } from '@/features/navigation/TabSwipe';
import { ScrollView, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming, Easing } from 'react-native-reanimated';

import { haptic } from '@/lib/haptics';
import { control, motion, radius, spacing, useTheme } from '@/theme';
import { PressableScale } from './PressableScale';
import { Text } from './Text';
import { Pressable } from './Pressable';

/** Filter chip. Selected = inverted (text on text-colored fill) — neutral, never the accent. */
export function Chip({ label, selected, onPress, small }: { label: string; selected?: boolean; onPress?: () => void; small?: boolean }) {
  const { c } = useTheme();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={
        onPress
          ? () => {
              haptic.select();
              onPress();
            }
          : undefined
      }
      style={{
        paddingHorizontal: small ? spacing.md : spacing.lg,
        minHeight: small ? control.xs : control.sm,
        justifyContent: 'center',
        borderRadius: radius.pill,
        backgroundColor: selected ? c.text : c.surfaceRaised,
      }}>
      <Text size="sm" weight="semibold" color={selected ? 'bg' : 'textSecondary'} numberOfLines={1}>
        {label}
      </Text>
    </PressableScale>
  );
}

/** Horizontal scrollable chip row (scrolling it never switches tabs). */
export function ChipRow({ children }: { children: React.ReactNode }) {
  const tabSwipe = useTabSwipeGesture();
  const row = (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingRight: spacing.lg }}>
      {children}
    </ScrollView>
  );
  return tabSwipe ? <GestureDetector gesture={Gesture.Native().blocksExternalGesture(tabSwipe)}>{row}</GestureDetector> : row;
}

const PAD = 3;

/** Segmented control (ranges, units): neutral track, sliding thumb, eased — no bounce. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  small,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  small?: boolean;
}) {
  const { c } = useTheme();
  const [w, setW] = useState(0);
  const idx = Math.max(0, options.findIndex((o) => o.value === value));
  const segW = w > 0 ? (w - PAD * 2) / options.length : 0;
  const x = useSharedValue(0);
  useEffect(() => {
    x.value = withTiming(idx * segW, { duration: motion.base, easing: Easing.out(Easing.cubic) });
  }, [idx, segW, x]);
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <View
      accessibilityRole="tablist"
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      style={{ flexDirection: 'row', backgroundColor: c.surfaceRaised, borderRadius: radius.sm + PAD, padding: PAD }}>
      {segW > 0 ? (
        <Animated.View style={[{ position: 'absolute', top: PAD, left: PAD, bottom: PAD, width: segW, borderRadius: radius.sm, backgroundColor: c.control }, thumb]} />
      ) : null}
      {options.map((o) => {
        const sel = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: sel }}
            onPress={() => {
              if (!sel) haptic.select();
              onChange(o.value);
            }}
            style={{ flex: 1, minHeight: small ? control.xs - PAD * 2 : control.sm - PAD * 2, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.xs }}>
            <Text size="sm" weight={sel ? 'semibold' : 'medium'} color={sel ? 'text' : 'textSecondary'} numberOfLines={1}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
