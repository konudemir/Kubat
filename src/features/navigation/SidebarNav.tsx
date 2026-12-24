import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BullMark, Icon, PressableScale, ProfileAvatar, Text } from '@/components';
import { QuickAddSheet } from '@/features/quickadd/QuickAddSheet';
import { haptic } from '@/lib/haptics';
import { t as tr } from '@/lib/i18n';
import { control, icon, layout, motion, radius, spacing, useTheme } from '@/theme';
import { TAB_ITEMS } from './TabBar';
import { WorkoutMiniBar } from './WorkoutMiniBar';
import { router } from '@/lib/nav';
import { Pressable } from '@/components/Pressable';

/**
 * Wide-window navigation (the web app on a laptop/desktop, see theme/layout.ts): a sidebar
 * on the left instead of the floating bottom bar. Same tabs, the same quick-add sheet, and the
 * minimized workout sits at the bottom of the sidebar.
 */
export function SidebarNav({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const [quick, setQuick] = useState(false);
  const activeName = state.routes[state.index]?.name;

  const press = (name: string) => {
    const route = state.routes.find((r) => r.name === name);
    if (!route) return;
    const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (route.name !== activeName && !event.defaultPrevented) {
      haptic.select();
      navigateToTab(route.key);
    }
  };

  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={tr('Main navigation')}
      style={{
        width: layout.sidebarWidth,
        paddingTop: insets.top + spacing.xl,
        paddingBottom: insets.bottom + spacing.lg,
        paddingHorizontal: spacing.md,
        backgroundColor: c.tabBar,
        borderRightWidth: StyleSheet.hairlineWidth,
        borderRightColor: c.border,
        gap: spacing.lg,
      }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.sm }}>
        <BullMark size={control.sm} />
        <Text size="lg" weight="bold">
          Kubat
        </Text>
      </View>

      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={tr('Quick add')}
        onPress={() => {
          haptic.tap();
          setQuick(true);
        }}
        style={{ height: control.md, borderRadius: radius.md, backgroundColor: c.accent, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm }}>
        <Icon name="plus" size={icon.md} color={c.onAccent} strokeWidth={2.25} />
        <Text weight="semibold" color="onAccent">
          {tr('Quick add')}
        </Text>
      </PressableScale>

      <View style={{ gap: spacing.xs }}>
        {TAB_ITEMS.map((tv) => {
          const focused = tv.name === activeName;
          return (
            <Pressable
              key={tv.name}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={tr(tv.title)}
              onPress={() => press(tv.name)}
              style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
                height: control.md,
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.md,
                paddingHorizontal: spacing.md,
                borderRadius: radius.md,
                backgroundColor: focused ? c.surfaceRaised : hovered ? c.surface : 'transparent',
                opacity: pressed ? motion.pressedOpacity : 1,
              })}>
              <Icon name={tv.icon} size={icon.md} color={focused ? c.tabActive : c.tabInactive} />
              <Text weight={focused ? 'semibold' : 'medium'} color={focused ? 'tabActive' : 'tabInactive'} numberOfLines={1}>
                {tr(tv.title)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={{ flex: 1 }} />
      <WorkoutMiniBar />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={tr('Profile')}
        onPress={() => router.push('/profile')}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.sm, opacity: pressed ? motion.pressedOpacity : 1 })}>
        <ProfileAvatar size={control.sm} />
        <Text color="textSecondary" numberOfLines={1} style={{ flex: 1 }}>
          {tr('Profile')}
        </Text>
      </Pressable>
      <QuickAddSheet visible={quick} onClose={() => setQuick(false)} />
    </View>
  );
}
