import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown, interpolateColor, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';

import { Text } from '@/components';
import { haptic } from '@/lib/haptics';
import { radius, spacing, useTheme, type ColorTokens } from '@/theme';

/** Onboarding motion: eased, no overshoot (springs made selections wobble). */
export const EASE = Easing.out(Easing.cubic);
export const enterUp = (delay = 0) => FadeInDown.duration(380).delay(delay).easing(EASE);

/** "Kubat" wordmark: letters glide in one by one, then one soft breath. */
export function Wordmark() {
  const { c } = useTheme();
  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = withDelay(900, withSequence(withTiming(1.03, { duration: 260, easing: EASE }), withTiming(1, { duration: 360, easing: Easing.inOut(Easing.quad) })));
  }, [pulse]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
  return (
    <Animated.View style={[{ flexDirection: 'row', alignItems: 'flex-end' }, style]}>
      {'Kubat'.split('').map((ch, i) => (
        <Animated.View key={i} entering={FadeInDown.duration(480).delay(120 + i * 80).easing(EASE)}>
          <Text weight="heavy" style={{ fontSize: 64, letterSpacing: -2, color: i === 0 ? c.accent : c.text }}>
            {ch}
          </Text>
        </Animated.View>
      ))}
      <Animated.View entering={FadeIn.duration(400).delay(650)} style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: c.accent, marginLeft: 4, marginBottom: 16 }} />
    </Animated.View>
  );
}

/** Big tappable choice card (goal, activity). Selection cross-fades colors and lifts slightly — no bounce. */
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
  const sel = useSharedValue(selected ? 1 : 0);
  const press = useSharedValue(0);
  useEffect(() => {
    sel.value = withTiming(selected ? 1 : 0, { duration: 240, easing: EASE });
  }, [selected, sel]);
  const from = { bg: c.surface, border: c.border };
  const to = { bg: c.accentSoft, border: c.accent };
  const card = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(sel.value, [0, 1], [from.bg, to.bg]),
    borderColor: interpolateColor(sel.value, [0, 1], [from.border, to.border]),
    transform: [{ scale: 1 - press.value * 0.02 + sel.value * 0.01 }],
  }));
  const iconBox = useAnimatedStyle(() => ({ transform: [{ scale: 1 + sel.value * 0.08 }] }));
  return (
    <Animated.View entering={enterUp(60 + index * 60)}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected }}
        onPressIn={() => press.set(withTiming(1, { duration: 120, easing: EASE }))}
        onPressOut={() => press.set(withTiming(0, { duration: 200, easing: EASE }))}
        onPress={() => {
          if (!selected) haptic.select();
          onPress();
        }}>
        <Animated.View style={[{ flexDirection: 'row', alignItems: 'center', gap: spacing.lg, padding: spacing.lg, minHeight: 84, borderRadius: radius.card, borderWidth: 2 }, card]}>
          <Animated.View style={[{ width: 52, height: 52, borderRadius: radius.lg, backgroundColor: c.surfaceRaised, alignItems: 'center', justifyContent: 'center' }, iconBox]}>
            <Ionicons name={icon} size={26} color={c[tint]} />
          </Animated.View>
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
          <View style={{ width: 26, height: 26, alignItems: 'center', justifyContent: 'center' }}>
            {selected ? (
              <Animated.View key="on" entering={FadeIn.duration(200)}>
                <Ionicons name="checkmark-circle" size={26} color={c.accent} />
              </Animated.View>
            ) : (
              <Ionicons name="ellipse-outline" size={26} color={c.border} />
            )}
          </View>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

/** Two-option toggle with a pill that glides to the selection (sex: male / female). */
export function GlideToggle<T extends string>({ options, value, onChange }: { options: { value: T; label: string; icon: keyof typeof Ionicons.glyphMap }[]; value: T | null; onChange: (v: T) => void }) {
  const { c } = useTheme();
  const [w, setW] = useState(0);
  const idx = options.findIndex((o) => o.value === value);
  const seg = w > 0 ? (w - 8) / options.length : 0;
  const x = useSharedValue(Math.max(0, idx) * seg);
  const shown = useSharedValue(idx >= 0 ? 1 : 0);
  useEffect(() => {
    if (idx >= 0) x.value = withTiming(idx * seg, { duration: 280, easing: EASE });
    shown.value = withTiming(idx >= 0 ? 1 : 0, { duration: 220 });
  }, [idx, seg, x, shown]);
  const pill = useAnimatedStyle(() => ({ opacity: shown.value, transform: [{ translateX: x.value }] }));
  return (
    <View
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      style={{ flexDirection: 'row', height: 58, padding: 4, borderRadius: radius.pill, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border }}>
      {seg > 0 ? <Animated.View style={[{ position: 'absolute', top: 4, bottom: 4, left: 4, width: seg, borderRadius: radius.pill, backgroundColor: c.accent }, pill]} /> : null}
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
            style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm }}>
            <Ionicons name={o.icon} size={19} color={sel ? c.onAccent : c.textSecondary} />
            <Text weight="bold" color={sel ? 'onAccent' : 'text'}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** 3-stop slider (slow / steady / fast) with a knob that glides between stops. */
export function PaceSlider<T extends string>({ options, value, onChange }: { options: { value: T; label: string; sub: string }[]; value: T; onChange: (v: T) => void }) {
  const { c } = useTheme();
  const [w, setW] = useState(0);
  const idx = Math.max(0, options.findIndex((o) => o.value === value));
  const seg = options.length > 1 ? w / (options.length - 1) : 0;
  const x = useSharedValue(0);
  useEffect(() => {
    x.value = withTiming(idx * seg, { duration: 300, easing: EASE });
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
