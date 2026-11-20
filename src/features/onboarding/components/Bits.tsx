import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming, ZoomIn } from 'react-native-reanimated';

import { PressableScale, Text } from '@/components';
import { haptic } from '@/lib/haptics';
import { motion, radius, spacing, useTheme, type ColorTokens } from '@/theme';

/** "Kubat" wordmark: letters spring in one by one, then a soft pulse. */
export function Wordmark() {
  const { c } = useTheme();
  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = withSequence(withTiming(1, { duration: 900 }), withSpring(1.06, { damping: 6 }), withSpring(1, { damping: 10 }));
  }, [pulse]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
  return (
    <Animated.View style={[{ flexDirection: 'row', alignItems: 'flex-end' }, style]}>
      {'Kubat'.split('').map((ch, i) => (
        <Animated.View key={i} entering={FadeInDown.delay(120 + i * 90).springify().damping(12)}>
          <Text weight="heavy" style={{ fontSize: 64, letterSpacing: -2, color: i === 0 ? c.accent : c.text }}>
            {ch}
          </Text>
        </Animated.View>
      ))}
      <Animated.View entering={ZoomIn.delay(700).springify()} style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: c.accent, marginLeft: 4, marginBottom: 16 }} />
    </Animated.View>
  );
}

/** Big tappable choice card (goal, activity). */
export function ChoiceCard({
  icon,
  title,
  subtitle,
  selected,
  onPress,
  tint = 'accent',
  index = 0,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  selected: boolean;
  onPress: () => void;
  tint?: keyof ColorTokens;
  index?: number;
}) {
  const { c } = useTheme();
  const s = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <Animated.View entering={FadeInDown.delay(80 + index * 70).springify().damping(16)} style={style}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected }}
        onPress={() => {
          haptic.select();
          s.set(withSequence(withSpring(0.95, { damping: 20, stiffness: 500 }), withSpring(1, { damping: 8 })));
          onPress();
        }}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.lg,
          padding: spacing.lg,
          minHeight: 84,
          borderRadius: radius.card,
          borderWidth: 2,
          borderColor: selected ? c.accent : c.border,
          backgroundColor: selected ? c.accentSoft : c.surface,
        }}>
        <View style={{ width: 52, height: 52, borderRadius: radius.lg, backgroundColor: c.surfaceRaised, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={icon} size={26} color={c[tint]} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text size="lg" weight="bold">
            {title}
          </Text>
          {subtitle ? (
            <Text size="sm" color="textSecondary">
              {subtitle}
            </Text>
          ) : null}
        </View>
        <Ionicons name={selected ? 'checkmark-circle' : 'ellipse-outline'} size={26} color={selected ? c.accent : c.border} />
      </Pressable>
    </Animated.View>
  );
}

/** Big chip used for sex selection. */
export function BigChip({ label, icon, selected, onPress }: { label: string; icon: keyof typeof Ionicons.glyphMap; selected: boolean; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <PressableScale
      onPress={() => {
        haptic.select();
        onPress();
      }}
      style={{
        flex: 1,
        height: 56,
        flexDirection: 'row',
        gap: spacing.sm,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radius.pill,
        borderWidth: 2,
        borderColor: selected ? c.accent : c.border,
        backgroundColor: selected ? c.accentSoft : c.surface,
      }}>
      <Ionicons name={icon} size={20} color={selected ? c.accent : c.textSecondary} />
      <Text weight="bold" color={selected ? 'accent' : 'text'}>
        {label}
      </Text>
    </PressableScale>
  );
}

/** 3-stop slider (slow / steady / fast): tap or drag-free stops with a springy knob. */
export function PaceSlider<T extends string>({ options, value, onChange }: { options: { value: T; label: string; sub: string }[]; value: T; onChange: (v: T) => void }) {
  const { c } = useTheme();
  const [w, setW] = useState(0);
  const idx = Math.max(0, options.findIndex((o) => o.value === value));
  const seg = options.length > 1 ? w / (options.length - 1) : 0;
  const x = useSharedValue(0);
  useEffect(() => {
    x.value = withSpring(idx * seg, motion.spring);
  }, [idx, seg, x]);
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: x.value - 14 }] }));
  const fill = useAnimatedStyle(() => ({ width: x.value }));
  return (
    <View style={{ gap: spacing.md }}>
      <View onLayout={(e) => setW(e.nativeEvent.layout.width - 28)} style={{ height: 28, justifyContent: 'center', marginHorizontal: 14 }}>
        <View style={{ height: 6, borderRadius: 3, backgroundColor: c.surfaceRaised }} />
        <Animated.View style={[{ position: 'absolute', left: 0, height: 6, borderRadius: 3, backgroundColor: c.accent }, fill]} />
        {options.map((o, i) => (
          <Pressable
            key={o.value}
            hitSlop={18}
            onPress={() => {
              if (o.value !== value) haptic.select();
              onChange(o.value);
            }}
            style={{ position: 'absolute', left: i * seg - 6, width: 12, height: 12, borderRadius: 6, backgroundColor: i <= idx ? c.accent : c.border }}
          />
        ))}
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, width: 28, height: 28, borderRadius: 14, backgroundColor: c.accent, borderWidth: 4, borderColor: c.surface }, knob]} />
      </View>
      <View style={{ flexDirection: 'row' }}>
        {options.map((o, i) => (
          <Pressable key={o.value} onPress={() => onChange(o.value)} style={{ flex: 1, alignItems: i === 0 ? 'flex-start' : i === options.length - 1 ? 'flex-end' : 'center' }}>
            <Text weight="bold" color={o.value === value ? 'accent' : 'textSecondary'}>
              {o.label}
            </Text>
            <Text size="xs" color="textMuted">
              {o.sub}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
