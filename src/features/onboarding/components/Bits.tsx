import { Icon, type IconName } from '@/components/Icon';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown, interpolateColor, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';

import { Text } from '@/components';
import { haptic } from '@/lib/haptics';
import { brand, control, icon as iconSize, radius, spacing, useTheme, type ColorTokens } from '@/theme';
import { Pressable } from '@/components/Pressable';

const KNOB = spacing.xxl - spacing.xs;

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
          <Text weight="bold" maxFontSizeMultiplier={1} style={{ fontSize: brand.wordmark, lineHeight: brand.wordmark * 1.15, letterSpacing: -2, color: i === 0 ? c.accent : c.text }}>
            {ch}
          </Text>
        </Animated.View>
      ))}
      <Animated.View entering={FadeIn.duration(400).delay(650)} style={{ width: brand.wordmarkDot, height: brand.wordmarkDot, borderRadius: radius.pill, backgroundColor: c.workouts, marginLeft: spacing.xs, marginBottom: spacing.lg }} />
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
  icon: IconName;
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
  const from = { bg: c.surface, border: c.surface };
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
        <Animated.View style={[{ flexDirection: 'row', alignItems: 'center', gap: spacing.lg, padding: spacing.lg, minHeight: control.lg + spacing.xl, borderRadius: radius.lg, borderWidth: 2 }, card]}>
          <Animated.View style={[{ width: control.md, height: control.md, borderRadius: radius.md, backgroundColor: c.surfaceRaised, alignItems: 'center', justifyContent: 'center' }, iconBox]}>
            <Icon name={icon} size={iconSize.lg} color={c[tint]} />
          </Animated.View>
          <View style={{ flex: 1 }}>
            <Text size="lg" weight="semibold">
              {title}
            </Text>
            {subtitle ? (
              <Text size="sm" color="textSecondary">
                {subtitle}
              </Text>
            ) : null}
          </View>
          <View style={{ width: iconSize.lg, height: iconSize.lg, alignItems: 'center', justifyContent: 'center' }}>
            {selected ? (
              <Animated.View key="on" entering={FadeIn.duration(200)}>
                <Icon name="check-circle" size={iconSize.lg} color={c.accent} />
              </Animated.View>
            ) : (
              <Icon name="circle" size={iconSize.lg} color={c.textMuted} />
            )}
          </View>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

/** Two-option toggle with a pill that glides to the selection (sex: male / female). */
export function GlideToggle<T extends string>({ options, value, onChange }: { options: { value: T; label: string; icon: IconName }[]; value: T | null; onChange: (v: T) => void }) {
  const { c } = useTheme();
  const [w, setW] = useState(0);
  const idx = options.findIndex((o) => o.value === value);
  const seg = w > 0 ? (w - spacing.xs * 2) / options.length : 0;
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
      style={{ flexDirection: 'row', height: control.lg, padding: spacing.xs, borderRadius: radius.pill, backgroundColor: c.surfaceRaised }}>
      {seg > 0 ? <Animated.View style={[{ position: 'absolute', top: spacing.xs, bottom: spacing.xs, left: spacing.xs, width: seg, borderRadius: radius.pill, backgroundColor: c.accent }, pill]} /> : null}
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
            <Icon name={o.icon} size={iconSize.md} color={sel ? c.onAccent : c.textSecondary} />
            <Text weight="semibold" color={sel ? 'onAccent' : 'text'}>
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
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: x.value - KNOB / 2 }] }));
  const fill = useAnimatedStyle(() => ({ width: x.value }));
  return (
    <View style={{ gap: spacing.md }}>
      <View onLayout={(e) => setW(e.nativeEvent.layout.width - KNOB)} style={{ height: KNOB, justifyContent: 'center', marginHorizontal: KNOB / 2 }}>
        <View style={{ height: spacing.sm, borderRadius: radius.pill, backgroundColor: c.surfaceRaised }} />
        <Animated.View style={[{ position: 'absolute', left: 0, height: spacing.sm, borderRadius: radius.pill, backgroundColor: c.accent }, fill]} />
        {options.map((o, i) => (
          <Pressable
            key={o.value}
            hitSlop={spacing.lg}
            onPress={() => {
              if (o.value !== value) haptic.select();
              onChange(o.value);
            }}
            style={{ position: 'absolute', left: i * seg - spacing.md / 2, width: spacing.md, height: spacing.md, borderRadius: radius.pill, backgroundColor: i <= idx ? c.accent : c.textMuted }}
          />
        ))}
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, width: KNOB, height: KNOB, borderRadius: radius.pill, backgroundColor: c.accent, borderWidth: spacing.xs, borderColor: c.surface }, knob]} />
      </View>
      <View style={{ flexDirection: 'row' }}>
        {options.map((o, i) => (
          <Pressable key={o.value} onPress={() => onChange(o.value)} style={{ flex: 1, alignItems: i === 0 ? 'flex-start' : i === options.length - 1 ? 'flex-end' : 'center' }}>
            <Text weight="semibold" color={o.value === value ? 'accent' : 'textSecondary'}>
              {o.label}
            </Text>
            <Text size="xs" color="textSecondary">
              {o.sub}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
