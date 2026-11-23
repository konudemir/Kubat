import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Button, Sheet, ShimmerCard, Text } from '@/components';
import { haptic } from '@/lib/haptics';
import { useSession } from '@/lib/session';
import { toast } from '@/lib/toast';
import { spacing } from '@/theme';
import { prepareExport, saveExportToFolder, shareExport, SHARE_TEXT_LIMIT, type PreparedExport } from './api';
import { exportSummary, formatBytes } from './logic';
import { t } from '@/lib/i18n';

/** "Export my data": builds one JSON file with everything, then Share or Save as file. */
export function ExportSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const userId = useSession((s) => s.session?.user.id ?? null);
  const [state, setState] = useState<{ kind: 'loading' } | { kind: 'ready'; data: PreparedExport } | { kind: 'error'; message: string }>({ kind: 'loading' });

  useEffect(() => {
    if (!visible || !userId) return;
    let cancelled = false;
    setState({ kind: 'loading' });
    prepareExport(userId)
      .then((data) => !cancelled && setState({ kind: 'ready', data }))
      .catch((e) => !cancelled && setState({ kind: 'error', message: e instanceof Error ? e.message : String(e) }));
    return () => {
      cancelled = true;
    };
  }, [visible, userId]);

  const share = async (p: PreparedExport) => {
    try {
      await shareExport(p);
    } catch (e) {
      toast.error(`Couldn't share: ${e instanceof Error ? e.message : String(e)}. Try Save as file.`);
    }
  };

  const saveFile = async (p: PreparedExport) => {
    try {
      if (await saveExportToFolder(p)) {
        haptic.success();
        toast.success(`Saved ${p.fileName}`);
        onClose();
      }
    } catch (e) {
      toast.error(`Couldn't save: ${e instanceof Error ? e.message : String(e)}`);
    }
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={t('Export my data')} subtitle={t('One JSON file with everything you logged')}>
      {state.kind === 'loading' ? (
        <View style={{ gap: spacing.sm }}>
          <Text color="textSecondary">{t('Collecting your data…')}</Text>
          <ShimmerCard lines={2} height={72} />
        </View>
      ) : null}
      {state.kind === 'error' ? (
        <Text color="danger">Export needs a connection. {state.message}</Text>
      ) : null}
      {state.kind === 'ready' ? (
        <View style={{ gap: spacing.md }}>
          <View style={{ gap: spacing.xs }}>
            <Text weight="semibold">{state.data.fileName}</Text>
            <Text size="sm" color="textSecondary">
              {exportSummary(state.data.doc.counts)} · {formatBytes(state.data.json.length)}
            </Text>
          </View>
          {state.data.json.length <= SHARE_TEXT_LIMIT ? (
            <Button title={t('Share')} icon="share" large onPress={() => void share(state.data)} />
          ) : (
            <Text size="sm" color="textSecondary">
              {t('Too large to share as text. Save it as a file instead.')}
            </Text>
          )}
          <Button title={t('Save as file')} icon="download" variant="secondary" onPress={() => void saveFile(state.data)} />
          <Text size="xs" color="textMuted">
            {t('Includes your profile, workouts, sets, templates, meals, foods, saved meals, water, weigh-ins, measurements and runs. Values are metric.')}
          </Text>
        </View>
      ) : null}
    </Sheet>
  );
}
