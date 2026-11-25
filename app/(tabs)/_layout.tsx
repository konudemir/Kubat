import { Tabs } from 'expo-router/js-tabs';

import { FloatingTabBar, TAB_ITEMS } from '@/features/navigation/TabBar';
import { useStarterTemplates } from '@/features/workouts/useStarterTemplates';
import { useAutoTargets } from '@/features/tdee/useAutoTargets';
import { useReminderSync } from '@/features/reminders/useReminderSync';
import { PartialDaysHost } from '@/features/diet/components/PartialDaysSheet';
import { useOncePushFromLastWorkout } from '@/features/workouts/useOncePushFromLastWorkout';
import { StaleWorkoutHost } from '@/features/workouts/StaleWorkoutHost';
import { t as tr } from '@/lib/i18n';
import { Dimensions, Easing } from 'react-native';

import { motion, useTheme } from '@/theme';

export const unstable_settings = { initialRouteName: 'today' };

/** Bottom tabs: Today · Workouts · [+] · Diet · Progress (floating custom bar). */
export default function TabLayout() {
  const { c } = useTheme();
  useStarterTemplates();
  useAutoTargets();
  useReminderSync();
  useOncePushFromLastWorkout();
  return (
    <>
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: c.bg },
        // Tabs slide sideways like pages (matches swiping between them).
        sceneStyleInterpolator: ({ current }) => ({
          sceneStyle: {
            transform: [{ translateX: current.progress.interpolate({ inputRange: [-1, 0, 1], outputRange: [-Dimensions.get('window').width, 0, Dimensions.get('window').width] }) }],
          },
        }),
        transitionSpec: { animation: 'timing', config: { duration: motion.base + 60, easing: Easing.out(Easing.cubic) } },
      }}>
      {TAB_ITEMS.map((tv) => (
        <Tabs.Screen key={tv.name} name={tv.name} options={{ title: tr(tv.title) }} />
      ))}
    </Tabs>
    <PartialDaysHost />
    <StaleWorkoutHost />
    </>
  );
}
