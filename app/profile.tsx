import { useState } from 'react';

import { Button, Card, Label, ListItem, Screen, Text } from '@/components';
import { deleteAllMyData, signOutEverywhere } from '@/features/profile/account';
import { TargetsSection, ThemeSection, UnitsSection, WorkoutSection } from '@/features/profile/components/SettingsSections';
import { UpdateInfoCard } from '@/features/profile/components/UpdateInfoCard';
import { WhatsNewSheet } from '@/features/whatsnew/WhatsNew';
import { RELEASE_NOTES } from '@/lib/releaseNotes';
import { BUILD_LABEL } from '@/lib/version';
import { confirm } from '@/lib/confirm';
import { useQueue } from '@/lib/queue/store';
import { flushQueue } from '@/lib/queue/sync';
import { useSession } from '@/lib/session';
import { toast } from '@/lib/toast';
import { spacing } from '@/theme';

export default function Profile() {
  const email = useSession((s) => s.session?.user.email ?? '');
  const pending = useQueue((s) => s.ops.length);
  const failed = useQueue((s) => s.failed);
  const lastSync = useQueue((s) => s.lastSyncAt);
  const [busy, setBusy] = useState(false);
  const [notes, setNotes] = useState(false);

  const signOut = async () => {
    const warn = pending ? `${pending} change(s) haven't synced yet and will be lost.` : '';
    if (!(await confirm('Sign out?', warn, 'Sign out'))) return;
    await signOutEverywhere();
  };

  const deleteData = async () => {
    if (!(await confirm('Delete ALL your data?', 'Workouts, meals, weigh-ins and all other logs will be permanently deleted from the server. This cannot be undone.', 'Delete'))) return;
    if (!(await confirm('Are you absolutely sure?', 'Last chance.', 'Delete everything'))) return;
    setBusy(true);
    try {
      await deleteAllMyData();
      toast.success('All your data was deleted');
    } catch (e) {
      toast.error(`Delete failed: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Card style={{ gap: spacing.xs }}>
        <Label>Account</Label>
        <Text weight="semibold">{email}</Text>
      </Card>
      <UpdateInfoCard />
      <UnitsSection />
      <TargetsSection />
      <WorkoutSection />
      <ThemeSection />
      <Card style={{ gap: spacing.sm }}>
        <Label>Sync</Label>
        <Text size="sm" color="textSecondary">
          {pending ? `${pending} change(s) waiting to sync` : 'All changes synced'}
          {lastSync ? ` · last sync ${new Date(lastSync).toLocaleTimeString()}` : ''}
        </Text>
        {failed.length ? (
          <Text size="sm" color="danger">
            {failed.length} change(s) were rejected by the server (last: {failed[failed.length - 1].lastError ?? 'unknown'}).
          </Text>
        ) : null}
        <Button title="Sync now" variant="secondary" icon="sync" onPress={() => void flushQueue().then(() => toast.info('Sync finished'))} />
        {failed.length ? <Button title="Clear rejected changes" variant="ghost" onPress={() => useQueue.getState().clearFailed()} /> : null}
      </Card>
      <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
        <ListItem icon="sparkles-outline" title="What's new" subtitle={`About Kubat · build ${BUILD_LABEL}`} onPress={() => setNotes(true)} />
      </Card>
      <WhatsNewSheet visible={notes} onClose={() => setNotes(false)} notes={RELEASE_NOTES} history />
      <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
        <ListItem icon="log-out-outline" title="Sign out" onPress={signOut} chevron={false} />
        <ListItem icon="trash-outline" title={busy ? 'Deleting…' : 'Delete all my data'} danger onPress={deleteData} chevron={false} />
      </Card>
    </Screen>
  );
}
