import { useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import Animated, { interpolate, useAnimatedReaction, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, Extrapolation } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { centeredColumn, control, spacing, useTheme, useWide } from '@/theme';
import { useTabBarSpace } from './Screen';
import { Text } from './Text';
import { ProfileAvatar } from './ProfileAvatar';
import { usePullRefresh } from './usePullRefresh';

type Props = {
  title: string;
  subtitle?: string;
  /** Header actions (icon buttons) shown next to the large title and in the compact bar. */
  right?: React.ReactNode;
  /** Replaces the default large title block (e.g. Today's greeting header). */
  header?: React.ReactNode;
  children: React.ReactNode;
  onRefresh?: () => void;
  refreshing?: boolean;
};

const COMPACT_H = control.lg;

/**
 * Tab root screen with a large title that collapses into a compact top bar
 * on scroll (reanimated). Reserves space for the floating tab bar. The
 * profile avatar (tap → Profile) is always in the top right of both bars.
 */
export function TabScreen({ title, subtitle, right, header, children, onRefresh, refreshing = false }: Props) {
  const { c } = useTheme();
  const pull = usePullRefresh(onRefresh, refreshing);
  const insets = useSafeAreaInsets();
  const bottom = useTabBarSpace();
  const column = centeredColumn(useWide());
  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y;
  });
  const [collapsed, setCollapsed] = useState(false);
  useAnimatedReaction(
    () => y.value > 50,
    (now, prev) => {
      if (now !== prev) scheduleOnRN(setCollapsed, now);
    },
  );
  const compact = useAnimatedStyle(() => ({
    opacity: interpolate(y.value, [30, 70], [0, 1], Extrapolation.CLAMP),
  }));
  const large = useAnimatedStyle(() => ({
    opacity: interpolate(y.value, [0, 60], [1, 0], Extrapolation.CLAMP),
    transform: [{ translateY: interpolate(y.value, [-100, 0, 100], [20, 0, -20], Extrapolation.CLAMP) }],
  }));
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[{ paddingHorizontal: spacing.lg, paddingTop: insets.top + spacing.md, paddingBottom: bottom, gap: spacing.lg }, column]}
        refreshControl={
          onRefresh ? (
            <RefreshControl refreshing={pull.refreshing} onRefresh={pull.onRefresh} tintColor={c.accent} colors={[c.accent]} progressBackgroundColor={c.surface} progressViewOffset={insets.top} />
          ) : undefined
        }>
        <Animated.View style={large}>
          {header ?? (
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm, paddingTop: spacing.sm }}>
              <View style={{ flex: 1 }}>
                {subtitle ? (
                  <Text size="sm" weight="medium" color="textSecondary">
                    {subtitle}
                  </Text>
                ) : null}
                <Text size="xl" weight="semibold" numberOfLines={1}>
                  {title}
                </Text>
              </View>
              {right}
              <ProfileAvatar />
            </View>
          )}
        </Animated.View>
        {children}
      </Animated.ScrollView>
      <Animated.View
        pointerEvents={collapsed ? 'auto' : 'none'}
        style={[
          {
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            paddingTop: insets.top,
            height: insets.top + COMPACT_H,
            backgroundColor: c.bg,
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderBottomColor: c.border,
            paddingHorizontal: spacing.lg,
          },
          compact,
        ]}>
        <View style={[{ flex: 1, flexDirection: 'row', alignItems: 'center' }, column]}>
          <Text weight="semibold" style={{ flex: 1 }} numberOfLines={1}>
            {title}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            {right}
            <ProfileAvatar size={control.sm} />
          </View>
        </View>
      </Animated.View>
    </View>
  );
}
