import { Tabs } from 'expo-router/js-tabs';

import { FloatingTabBar, TAB_ITEMS } from '@/features/navigation/TabBar';
import { useProfileSync } from '@/features/profile/sync';
import { useStarterTemplates } from '@/features/workouts/useStarterTemplates';
import { useAutoTargets } from '@/features/tdee/useAutoTargets';
import { useReminderSync } from '@/features/reminders/useReminderSync';
import { PartialDaysHost } from '@/features/diet/components/PartialDaysSheet';
import { t as tr } from '@/lib/i18n';
import { useTheme } from '@/theme';

export const unstable_settings = { initialRouteName: 'today' };

/** Bottom tabs: Today · Workouts · [+] · Diet · Progress (floating custom bar). */
export default function TabLayout() {
  const { c } = useTheme();
  useProfileSync();
  useStarterTemplates();
  useAutoTargets();
  useReminderSync();
  return (
    <>
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: c.bg },
        animation: 'fade',
      }}>
      {TAB_ITEMS.map((tv) => (
        <Tabs.Screen key={tv.name} name={tv.name} options={{ title: tr(tv.title) }} />
      ))}
    </Tabs>
    <PartialDaysHost />
    </>
  );
}
