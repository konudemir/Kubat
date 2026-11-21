import { router } from 'expo-router';
import { Pressable, useWindowDimensions, View } from 'react-native';
import Animated, { Extrapolation, interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';

import { Avatar, IconButton, Text } from '@/components';
import { radius, spacing, useTheme } from '@/theme';

export const HERO_HEIGHT = 300;

type Props = { name: string; email: string; memberSince: string; initials: string; onEditName: () => void; scrollY: SharedValue<number>; premium?: boolean };

/** Full-width gradient header with a cyan glow behind a large avatar. Parallax + fade on scroll. */
export function ProfileHero({ name, email, memberSince, initials, onEditName, scrollY, premium }: Props) {
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const h = HERO_HEIGHT + insets.top;
  const content = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [0, 140], [1, 0], Extrapolation.CLAMP),
    transform: [
      { translateY: interpolate(scrollY.value, [-120, 0, 200], [-30, 0, 60], Extrapolation.CLAMP) },
      { scale: interpolate(scrollY.value, [-120, 0, 200], [1.08, 1, 0.9], Extrapolation.CLAMP) },
    ],
  }));
  return (
    <View style={{ height: h }}>
      <Svg width={width} height={h} style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id="heroBg" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={c.heroFrom} />
            <Stop offset="1" stopColor={c.heroTo} />
          </LinearGradient>
          <RadialGradient id="heroGlow" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={c.glow} stopOpacity={0.35} />
            <Stop offset="0.6" stopColor={c.glow} stopOpacity={0.08} />
            <Stop offset="1" stopColor={c.glow} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x={0} y={0} width={width} height={h} fill="url(#heroBg)" />
        <Circle cx={width / 2} cy={insets.top + 104} r={150} fill="url(#heroGlow)" />
      </Svg>
      <View style={{ position: 'absolute', top: insets.top + spacing.xs, left: spacing.sm }}>
        <IconButton icon="chevron-back" onPress={() => router.back()} label="Back" />
      </View>
      <Animated.View style={[{ alignItems: 'center', paddingTop: insets.top + spacing.xxl, gap: spacing.xs }, content]}>
        <Avatar initials={initials} size={96} />
        <Pressable onPress={onEditName} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.md, maxWidth: '85%' }}>
          <Text size="xxl" weight="heavy" numberOfLines={1}>
            {name || 'Add your name'}
          </Text>
          <View style={{ width: 24, height: 24, borderRadius: radius.pill, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Text size="xs" color="accent" weight="bold">
              ✎
            </Text>
          </View>
        </Pressable>
        <Text size="sm" color="textSecondary" numberOfLines={1}>
          {email}
        </Text>
        {premium ? <PremiumBadge /> : null}
        {memberSince ? (
          <Text size="xs" color="textMuted">
            Member since {memberSince}
          </Text>
        ) : null}
      </Animated.View>
    </View>
  );
}

/** Compact top bar (small avatar + name) that fades in once the hero scrolls away. */
export function ProfileCompactBar({ name, initials, scrollY }: { name: string; initials: string; scrollY: SharedValue<number> }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const style = useAnimatedStyle(() => ({ opacity: interpolate(scrollY.value, [150, 210], [0, 1], Extrapolation.CLAMP) }));
  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        {
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          paddingTop: insets.top,
          height: insets.top + 56,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
          paddingHorizontal: spacing.sm,
          backgroundColor: c.bg,
          borderBottomWidth: 1,
          borderBottomColor: c.border,
        },
        style,
      ]}>
      <IconButton icon="chevron-back" onPress={() => router.back()} label="Back" />
      <Avatar initials={initials} size={30} />
      <Text weight="bold" size="lg" numberOfLines={1} style={{ flex: 1 }}>
        {name || 'Profile'}
      </Text>
    </Animated.View>
  );
}

/** Small "Premium" pill (profiles.is_premium). */
export function PremiumBadge() {
  const { c } = useTheme();
  return (
    <View style={{ paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.pill, backgroundColor: c.accentSoft }}>
      <Text size="xs" weight="semibold" color="accent">
        Premium
      </Text>
    </View>
  );
}
