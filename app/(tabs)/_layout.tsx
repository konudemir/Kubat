import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router/js-tabs';

import { useProfileSync } from '@/features/profile/sync';
import { useTheme } from '@/theme';

type IconName = keyof typeof Ionicons.glyphMap;

const TABS: { name: string; title: string; icon: IconName; iconActive: IconName }[] = [
  { name: 'workouts', title: 'Workouts', icon: 'barbell-outline', iconActive: 'barbell' },
  { name: 'diet', title: 'Diet', icon: 'restaurant-outline', iconActive: 'restaurant' },
  { name: 'runs', title: 'Runs', icon: 'walk-outline', iconActive: 'walk' },
  { name: 'profile', title: 'Profile', icon: 'person-circle-outline', iconActive: 'person-circle' },
];

export default function TabLayout() {
  const { c } = useTheme();
  useProfileSync();
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: c.surface },
        headerTintColor: c.text,
        headerTitleStyle: { fontWeight: '700' },
        headerShadowVisible: false,
        tabBarStyle: { backgroundColor: c.tabBar, borderTopColor: c.border, height: 64, paddingTop: 6 },
        tabBarActiveTintColor: c.tabActive,
        tabBarInactiveTintColor: c.tabInactive,
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600', marginBottom: 6 },
        sceneStyle: { backgroundColor: c.bg },
      }}>
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarIcon: ({ focused, color, size }) => <Ionicons name={focused ? t.iconActive : t.icon} color={color as string} size={size} />,
          }}
        />
      ))}
    </Tabs>
  );
}
