import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { Linking, View } from 'react-native';

import { Button, ListItem, Rows, Sheet, Text } from '@/components';
import { aiAppName, aiAppUrl, AI_APPS, MAX_PREFILL_CHARS, type AiApp } from '@/features/diet/logic/aiApps';
import { t } from '@/lib/i18n';
import { toast } from '@/lib/toast';
import { spacing } from '@/theme';

/** "Open in AI" (ChatGPT / Claude / Gemini, always copies too) + "Copy text". */
export function AskAiActions({ text, disabled }: { text: string; disabled?: boolean }) {
  const [picker, setPicker] = useState(false);
  const fits = text.length <= MAX_PREFILL_CHARS;

  const copy = async () => {
    await Clipboard.setStringAsync(text);
  };

  const openIn = async (app: AiApp) => {
    setPicker(false);
    await copy();
    const prefill = fits && !!AI_APPS.find((a) => a.id === app)?.prefill;
    try {
      await Linking.openURL(aiAppUrl(app, text));
      toast.info(prefill ? t('Copied too. If {app} didn’t fill it in, paste it and send', { app: aiAppName(app) }) : t('Copied. Paste it in the chat and send'));
    } catch {
      toast.error(`${t('Couldn’t open {app}.', { app: aiAppName(app) })} ${t('Copied. Paste it in the chat and send')}`);
    }
  };

  return (
    <View style={{ gap: spacing.sm }}>
      <Button title={t('Open in AI')} icon="sparkles" onPress={() => setPicker(true)} disabled={disabled} large />
      <Button
        title={t('Copy text')}
        icon="copy"
        variant="secondary"
        disabled={disabled}
        onPress={() => {
          void copy().then(() => toast.info(t('Copied. Paste it in any AI chat and send')));
        }}
      />
      <Sheet visible={picker} onClose={() => setPicker(false)} title={t('Open in AI')} subtitle={t('The text is copied too, in case you need to paste it.')}>
        <Rows>
          {AI_APPS.map((a) => (
            <ListItem
              key={a.id}
              icon="sparkles"
              title={a.name}
              subtitle={a.prefill && fits ? t('Text filled in where the app supports it') : t('Paste the text when it opens')}
              onPress={() => void openIn(a.id)}
            />
          ))}
        </Rows>
        <Text size="xs" color="textMuted">
          {t('Opens the app if it’s installed, otherwise the website.')}
        </Text>
      </Sheet>
    </View>
  );
}
