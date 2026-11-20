import { router, Stack } from 'expo-router';

import { EmptyState, Screen } from '@/components';

export default function NotFound() {
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Not found' }} />
      <EmptyState icon="help-circle-outline" title="Screen not found" action="Go home" onAction={() => router.replace('/')} />
    </Screen>
  );
}
