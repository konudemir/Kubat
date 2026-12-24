import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useState } from 'react';
import { View } from 'react-native';

import { Icon, PressableScale, Text, type IconName } from '@/components';
import { QuickAddSheet } from '@/features/quickadd/QuickAddSheet';
import { haptic } from '@/lib/haptics';
import { icon, radius, spacing, tabBar, useTheme } from '@/theme';
import { WorkoutMiniBar } from './WorkoutMiniBar';
import type { TabName } from './tabs';
import { t as tr, tk } from '@/lib/i18n';
import { Pressable } from '@/components/Pressable';

/** Tab routes in bar order. The + button sits in the middle (not a route). */
export const TAB_ITEMS: { name: TabName; title: string; icon: IconName }[] = [
  { name: 'today', title: tk('Today'), icon: 'home' },
  { name: 'workouts', title: tk('Workouts|tab'), icon: 'dumbbell' },
  { name: 'diet', title: tk('Diet'), icon: 'utensils' },
  { name: 'progress', title: tk('Progress'), icon: 'chart' },
];
const PLUS_SLOT = 2;

/**
 * Floating tab bar: one surface pill above the system nav bar. Active tab =
 * full-contrast icon + label (no indicator blob); the accent is reserved for
 * the + (quick add) in the middle. A minimized workout sits right above it.
 */
export function FloatingTabBar({ state, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const { c } = useTheme();
  const [quick, setQuick] = useState(false);
  const activeName = state.routes[state.index]?.name;

  const press = (name: string) => {
    const route = state.routes.find((r) => r.name === name);
    if (!route) return;
    const focused = route.name === activeName;
    const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (!focused && !event.defaultPrevented) {
      haptic.select();
      navigateToTab(route.key);
    }
  };

  return (
    <>
      <View pointerEvents="box-none" style={{ position: 'absolute', left: tabBar.inset, right: tabBar.inset, bottom: insets.bottom + tabBar.inset, gap: spacing.sm }}>
        <WorkoutMiniBar />
        <View style={{ height: tabBar.height, flexDirection: 'row', alignItems: 'center', backgroundColor: c.tabBar, borderRadius: radius.lg, paddingHorizontal: spacing.xs }}>
          {TAB_ITEMS.map((tv, i) => {
            const focused = tv.name === activeName;
            const item = (
              <Pressable
                key={tv.name}
                accessibilityRole="tab"
                accessibilityState={{ selected: focused }}
                accessibilityLabel={tr(tv.title)}
                onPress={() => press(tv.name)}
                style={{ flex: 1, height: '100%', alignItems: 'center', justifyContent: 'center', gap: spacing.xs }}>
                <Icon name={tv.icon} size={icon.lg - 2} color={focused ? c.tabActive : c.tabInactive} />
                <Text size="xs" weight={focused ? 'semibold' : 'medium'} color={focused ? 'tabActive' : 'tabInactive'} numberOfLines={1} maxFontSizeMultiplier={1.15}>
                  {tr(tv.title)}
                </Text>
              </Pressable>
            );
            if (i !== PLUS_SLOT) return item;
            return [
              <View key="plus" style={{ flex: 1, alignItems: 'center' }}>
                <PressableScale
                  accessibilityRole="button"
                  accessibilityLabel={tr('Quick add')}
                  onPress={() => {
                    haptic.tap();
                    setQuick(true);
                  }}
                  style={{ width: tabBar.plus, height: tabBar.plus - spacing.sm, borderRadius: radius.md, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name="plus" size={icon.lg + 2} color={c.onAccent} strokeWidth={2.25} />
                </PressableScale>
              </View>,
              item,
            ];
          })}
        </View>
      </View>
      <QuickAddSheet visible={quick} onClose={() => setQuick(false)} />
    </>
  );
}
