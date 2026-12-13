import { Tabs } from 'expo-router/js-tabs';

import { SidebarNav } from '@/features/navigation/SidebarNav';
import { FloatingTabBar, TAB_ITEMS } from '@/features/navigation/TabBar';
import { useTabBack } from '@/features/navigation/useTabBack';
import { useStarterTemplates } from '@/features/workouts/useStarterTemplates';
import { useAutoTargets } from '@/features/tdee/useAutoTargets';
import { useReminderSync } from '@/features/reminders/useReminderSync';
import { useWidgetSync } from '@/features/widget/sync';
import { PartialDaysHost } from '@/features/diet/components/PartialDaysSheet';
import { useOncePushFromLastWorkout } from '@/features/workouts/useOncePushFromLastWorkout';
import { StaleWorkoutHost } from '@/features/workouts/StaleWorkoutHost';
import { t as tr } from '@/lib/i18n';

import { useTheme, useWide } from '@/theme';

export const unstable_settings = { initialRouteName: 'today' };

/**
 * Bottom tabs: Today · Workouts · [+] · Diet · Progress (floating custom bar).
 * Wide windows (desktop web, theme/layout.ts): the same tabs as a sidebar on the left.
 */
export default function TabLayout() {
  const { c } = useTheme();
  const wide = useWide();
  useStarterTemplates();
  useAutoTargets();
  useReminderSync();
  useWidgetSync();
  useOncePushFromLastWorkout();
  useTabBack();
  return (
    <>
    <Tabs
      tabBar={(props) => (wide ? <SidebarNav {...props} /> : <FloatingTabBar {...props} />)}
      screenOptions={{
        headerShown: false,
        tabBarPosition: wide ? 'left' : 'bottom',
        sceneStyle: { backgroundColor: c.bg },
        // Plain fade between tabs (the sideways slide + tab swipe were removed
        // on 2026-11-24 after they broke touch/scrolling on the phone).
        animation: 'fade',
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
