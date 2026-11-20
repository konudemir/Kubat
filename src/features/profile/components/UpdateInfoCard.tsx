import { View } from 'react-native';

import { Button, Card, Label, Text } from '@/components';
import { applyUpdate, checkAndFetchUpdate, getUpdateInfo, useUpdateState } from '@/lib/updates';
import { spacing } from '@/theme';

const STATUS_TEXT: Record<string, string> = {
  idle: 'Not checked yet',
  checking: 'Checking…',
  downloading: 'Downloading update…',
  ready: 'Update downloaded — restart to apply',
  'up-to-date': 'Up to date',
  error: 'Check failed',
  disabled: 'Updates disabled in this build (dev)',
};

/** "Which version am I running?" — how to confirm an OTA update arrived. */
export function UpdateInfoCard() {
  const info = getUpdateInfo();
  const { status, error, lastCheckedAt } = useUpdateState();
  const rows: [string, string][] = [
    ['Build label', info.buildLabel],
    ['App version', info.appVersion],
    ['Update ID', info.updateId],
    ['Update message', info.updateMessage],
    ['Created at', info.createdAt],
    ['Channel', info.channel],
    ['Runtime version', info.runtimeVersion],
    ['Commit', info.commit],
  ];
  return (
    <Card style={{ gap: spacing.sm }}>
      <Label>App & updates</Label>
      {rows.map(([k, v]) => (
        <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md }}>
          <Text size="sm" color="textSecondary">
            {k}
          </Text>
          <Text size="sm" weight={k === 'Build label' ? 'bold' : 'regular'} color={k === 'Build label' ? 'accent' : 'text'} style={{ flexShrink: 1, textAlign: 'right' }} selectable>
            {v}
          </Text>
        </View>
      ))}
      <Text size="sm" color={status === 'error' ? 'danger' : status === 'ready' ? 'success' : 'textSecondary'}>
        {STATUS_TEXT[status]}
        {error ? `: ${error}` : ''}
        {lastCheckedAt ? ` · ${new Date(lastCheckedAt).toLocaleTimeString()}` : ''}
      </Text>
      {status === 'ready' ? (
        <Button title="Restart to apply update" icon="refresh" onPress={applyUpdate} />
      ) : (
        <Button title="Check for updates" icon="cloud-download-outline" variant="secondary" loading={status === 'checking' || status === 'downloading'} onPress={() => void checkAndFetchUpdate()} />
      )}
    </Card>
  );
}
