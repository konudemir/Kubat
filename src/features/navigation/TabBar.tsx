import { Ionicons } from '@expo/vector-icons';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { PressableScale, Text } from '@/components';
import { QuickAddSheet } from '@/features/quickadd/QuickAddSheet';
import { haptic } from '@/lib/haptics';
import { motion, radius, tabBar, useTheme } from '@/theme';

type IconName = keyof typeof Ionicons.glyphMap;

/** Tab routes in bar order. The + button sits in the middle (not a route). */
export const TAB_ITEMS: { name: string; title: string; icon: IconName; iconActive: IconName }[] = [
  { name: 'today', title: 'Today', icon: 'home-outline', iconActive: 'home' },
  { name: 'workouts', title: 'Workouts', icon: 'barbell-outline', iconActive: 'barbell' },
  { name: 'diet', title: 'Diet', icon: 'restaurant-outline', iconActive: 'restaurant' },
  { name: 'progress', title: 'Progress', icon: 'stats-chart-outline', iconActive: 'stats-chart' },
];
const PLUS_SLOT = 2;
const SLOTS = TAB_ITEMS.length + 1;
const slotOf = (tabIndex: number) => (tabIndex >= PLUS_SLOT ? tabIndex + 1 : tabIndex);

/**
 * Floating pill tab bar: inset from the edges and above the system nav bar,
 * animated cyan pill sliding behind the active tab, raised + in the center
 * that opens the quick-add sheet.
 */
export function FloatingTabBar({ state, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const { c } = useTheme();
  const [width, setWidth] = useState(0);
  const [quick, setQuick] = useState(false);
  const activeName = state.routes[state.index]?.name;
  const activeTab = TAB_ITEMS.findIndex((t) => t.name === activeName);
  const slotW = width / SLOTS;
  const x = useSharedValue(0);
  useEffect(() => {
    if (activeTab >= 0 && slotW > 0) x.value = withSpring(slotOf(activeTab) * slotW, motion.spring);
  }, [activeTab, slotW, x]);
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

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
      <View
        pointerEvents="box-none"
        style={{ position: 'absolute', left: tabBar.inset, right: tabBar.inset, bottom: insets.bottom + tabBar.inset, height: tabBar.height }}>
        <View
          onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
          style={{
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: c.surface,
            borderRadius: radius.pill,
            borderWidth: 1,
            borderColor: c.border,
            elevation: 12,
            shadowColor: c.black,
            shadowOpacity: 0.25,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 6 },
          }}>
          {activeTab >= 0 && slotW > 0 ? (
            <Animated.View
              style={[{ position: 'absolute', left: 4, top: 6, bottom: 6, width: slotW - 8, borderRadius: radius.pill, backgroundColor: c.accentSoft }, pill]}
            />
          ) : null}
          {TAB_ITEMS.map((t, i) => {
            const focused = i === activeTab;
            const item = (
              <Pressable
                key={t.name}
                accessibilityRole="tab"
                accessibilityState={{ selected: focused }}
                accessibilityLabel={t.title}
                onPress={() => press(t.name)}
                style={{ flex: 1, height: '100%', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
                <Ionicons name={focused ? t.iconActive : t.icon} size={22} color={focused ? c.accent : c.textSecondary} />
                <Text size="xs" weight={focused ? 'bold' : 'medium'} color={focused ? 'accent' : 'textSecondary'} style={{ fontSize: 10.5 }} numberOfLines={1}>
                  {t.title}
                </Text>
              </Pressable>
            );
            if (i !== PLUS_SLOT) return item;
            return [
              <View key="plus" style={{ flex: 1, alignItems: 'center' }}>
                <PressableScale
                  accessibilityRole="button"
                  accessibilityLabel="Quick add"
                  scaleTo={0.9}
                  onPress={() => {
                    haptic.medium();
                    setQuick(true);
                  }}
                  style={{
                    width: tabBar.plus,
                    height: tabBar.plus,
                    marginTop: -18,
                    borderRadius: radius.pill,
                    backgroundColor: c.accent,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 4,
                    borderColor: c.bg,
                    elevation: 10,
                    shadowColor: c.accent,
                    shadowOpacity: 0.45,
                    shadowRadius: 12,
                    shadowOffset: { width: 0, height: 4 },
                  }}>
                  <Ionicons name="add" size={30} color={c.onAccent} />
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
