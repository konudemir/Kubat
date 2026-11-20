import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { haptic } from '@/lib/haptics';
import { motion, radius, spacing, useTheme } from '@/theme';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

export function Chip({ label, selected, onPress, small }: { label: string; selected?: boolean; onPress?: () => void; small?: boolean }) {
  const { c } = useTheme();
  return (
    <PressableScale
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
        height: small ? 30 : 36,
        justifyContent: 'center',
        borderRadius: radius.pill,
        backgroundColor: selected ? c.accent : c.surface,
        borderWidth: 1,
        borderColor: selected ? c.accent : c.border,
      }}>
      <Text size="sm" weight="semibold" color={selected ? 'onAccent' : 'textSecondary'}>
        {label}
      </Text>
    </PressableScale>
  );
}

/** Horizontal scrollable chip row. */
export function ChipRow({ children }: { children: React.ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingRight: spacing.lg }}>
      {children}
    </ScrollView>
  );
}

/** Segmented control for 2-4 options with a sliding pill indicator. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const { c } = useTheme();
  const [w, setW] = useState(0);
  const idx = Math.max(0, options.findIndex((o) => o.value === value));
  const segW = w > 0 ? (w - 6) / options.length : 0;
  const x = useSharedValue(0);
  useEffect(() => {
    x.value = withSpring(idx * segW, motion.spring);
  }, [idx, segW, x]);
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <View
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      style={{ flexDirection: 'row', backgroundColor: c.surfaceRaised, borderRadius: radius.pill, padding: 3, borderWidth: 1, borderColor: c.border }}>
      {segW > 0 ? (
        <Animated.View style={[{ position: 'absolute', top: 3, left: 3, bottom: 3, width: segW, borderRadius: radius.pill, backgroundColor: c.accent }, pill]} />
      ) : null}
      {options.map((o) => {
        const sel = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="button"
            accessibilityState={{ selected: sel }}
            onPress={() => {
              if (!sel) haptic.select();
              onChange(o.value);
            }}
            style={{ flex: 1, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill }}>
            <Text size="sm" weight="semibold" color={sel ? 'onAccent' : 'textSecondary'} numberOfLines={1}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
