import { Stack } from 'expo-router';

import { EmptyState, Screen } from '@/components';
import { t } from '@/lib/i18n';
import { router } from '@/lib/nav';

export default function NotFound() {
  return (
    <Screen>
      <Stack.Screen options={{ title: t('Not found') }} />
      <EmptyState icon="help" title={t('Screen not found')} action={t('Go home')} onAction={() => router.replace('/')} />
    </Screen>
  );
}
