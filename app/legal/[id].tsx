import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Screen, Segmented, Text } from '@/components';
import { LegalMarkdown } from '@/features/legal/components/LegalMarkdown';
import { LEGAL_DOCS, LEGAL_DOC_IDS } from '@/features/legal/data/documents.generated';
import { versionLabel } from '@/features/legal/display';
import { legalLang, lt } from '@/features/legal/lang';
import type { LegalLang } from '@/features/legal/types';
import { t } from '@/lib/i18n';

/** Full text of a legal document (works signed out too: linked from sign-up). Language follows the phone, switchable. */
export default function LegalDocument() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [lang, setLang] = useState<LegalLang>(legalLang());
  const doc = (LEGAL_DOC_IDS as readonly string[]).includes(id ?? '') ? LEGAL_DOCS[id as (typeof LEGAL_DOC_IDS)[number]] : null;
  if (!doc) {
    return (
      <Screen>
        <Stack.Screen options={{ title: '' }} />
        <Text>{lt(lang, 'notFound')}</Text>
      </Screen>
    );
  }
  return (
    <Screen>
      <Stack.Screen options={{ title: doc[lang].title }} />
      <Segmented<LegalLang>
        value={lang}
        onChange={setLang}
        options={[
          { value: 'en', label: 'English' },
          { value: 'tr', label: 'Türkçe' },
        ]}
      />
      <Text size="xs" color="textMuted">
        {lt(lang, 'language')}: {lang === 'en' ? 'English' : 'Türkçe'} · {lt(lang, 'version', { version: versionLabel(doc.version, lang) })}
      </Text>
      <LegalMarkdown body={doc[lang].body} />
    </Screen>
  );
}
