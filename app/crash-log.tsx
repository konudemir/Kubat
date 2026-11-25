import * as Clipboard from 'expo-clipboard';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, EmptyState, Screen, Text } from '@/components';
import { clearCrashLog, useCrashLog, type CrashEntry } from '@/lib/crash';
import { crashLogText } from '@/lib/crash/logic';
import { confirm } from '@/lib/confirm';
import { formatDayLabel, formatTime, toDay } from '@/lib/dates';
import { t } from '@/lib/i18n';
import { toast } from '@/lib/toast';
import { spacing } from '@/theme';

/**
 * Profile → App → Crash log: uncaught errors saved on this phone
 * (src/lib/crash). Copy them and paste into a Claude session to get a fix.
 * Nothing here is sent anywhere.
 */
export default function CrashLogScreen() {
  const entries = useCrashLog((s) => s.entries);
  const copy = async () => {
    try {
      await Clipboard.setStringAsync(crashLogText(entries));
      toast.success(t('Crash log copied'));
    } catch {
      toast.error(t('Couldn’t copy the crash log.'));
    }
  };
  const clear = async () => {
    if (await confirm(t('Clear the crash log?'), t('The saved errors are removed from this phone.'), t('Clear'))) await clearCrashLog();
  };
  return (
    <Screen>
      <Stack.Screen options={{ title: t('Crash log') }} />
      <Text size="sm" color="textSecondary">
        {t('If Kubat closes or shows an error, the details are saved here on your phone and never sent anywhere. Copy them and paste them into a chat with Claude to get it fixed.')}
      </Text>
      {entries.length === 0 ? (
        <EmptyState icon="check" title={t('No crashes saved')} message={t('Errors will show up here if anything goes wrong.')} />
      ) : (
        <>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Button title={t('Copy all')} icon="copy" variant="secondary" onPress={() => void copy()} style={{ flex: 1 }} />
            <Button title={t('Clear')} icon="trash" variant="ghost" onPress={() => void clear()} style={{ flex: 1 }} />
          </View>
          {entries.map((e) => (
            <Entry key={e.id} e={e} />
          ))}
        </>
      )}
    </Screen>
  );
}

function Entry({ e }: { e: CrashEntry }) {
  const [open, setOpen] = useState(false);
  return (
    <Card onPress={() => setOpen((v) => !v)} style={{ gap: spacing.xs }}>
      <Text size="xs" color={e.fatal ? 'danger' : 'textSecondary'} weight="semibold">
        {e.fatal ? t('App closed') : t('Error')} · {formatDayLabel(toDay(new Date(e.at)))} {formatTime(e.at)} · {t('Build {label}', { label: e.build })}
      </Text>
      <Text size="sm" weight="medium" selectable>
        {e.name}: {e.message}
      </Text>
      {open && e.stack ? (
        <Text size="xs" color="textSecondary" selectable>
          {e.stack}
        </Text>
      ) : e.stack ? (
        <Text size="xs" color="textMuted">
          {t('Tap to show details')}
        </Text>
      ) : null}
    </Card>
  );
}
