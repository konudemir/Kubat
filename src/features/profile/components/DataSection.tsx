import { router } from 'expo-router';
import { useState } from 'react';

import { ListItem } from '@/components';
import { ExportSheet } from '@/features/export/ExportSheet';
import { ImportSheet } from '@/features/import/ImportSheet';
import { t } from '@/lib/i18n';
import { Section } from './Section';

/** Export, privacy (consents, documents, withdraw, deletion). */
export function DataSection({ enterIndex }: { enterIndex?: number }) {
  const [open, setOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  return (
    <Section
      title={t('Your data')}
      enterIndex={enterIndex}
      sheets={
        <>
          <ExportSheet visible={open} onClose={() => setOpen(false)} />
          <ImportSheet visible={importOpen} onClose={() => setImportOpen(false)} />
        </>
      }>
      <ListItem icon="download" title={t('Export my data')} subtitle={t('One JSON file · share or save')} onPress={() => setOpen(true)} />
      <ListItem icon="upload" title={t('Import data')} subtitle={t('Kubat backup, Strong or Hevy')} onPress={() => setImportOpen(true)} />
      <ListItem icon="shield" title={t('Privacy')} subtitle={t('Consents, documents, withdraw, delete')} onPress={() => router.push('/privacy')} />
    </Section>
  );
}
