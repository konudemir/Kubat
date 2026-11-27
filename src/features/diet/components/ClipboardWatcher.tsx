import * as Clipboard from 'expo-clipboard';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform, View } from 'react-native';

import { Button, Sheet, Text } from '@/components';
import { useSettings } from '@/lib/settings';
import { spacing } from '@/theme';
import { clipboardMealAnswer } from '../logic/clipboard';
import { buildMealPrompt } from '../logic/prompt';
import { useMealDraft } from '../state/draft';
import { t } from '@/lib/i18n';

/** Only look at the clipboard this long after the prompt was copied. */
const WINDOW_MS = 30 * 60 * 1000;
/** Android grants clipboard access only once the window has focus again. */
const READ_DELAY_MS = 400;

/**
 * When the user copied the AI prompt and comes back to Kubat, read the
 * clipboard (after asking once) and hand a valid meal answer to `onAnswer`.
 * Anything that isn't valid meal JSON is ignored silently.
 */
export function ClipboardWatcher(props: { onAnswer: (text: string) => void }) {
  // Web: browsers only allow clipboard reads right after a click, so the answer is pasted by hand (Paste button / Ctrl+V).
  return Platform.OS === 'web' ? null : <NativeClipboardWatcher {...props} />;
}

function NativeClipboardWatcher({ onAnswer }: { onAnswer: (text: string) => void }) {
  const access = useSettings((s) => s.clipboardAccess);
  const [asking, setAsking] = useState(false);
  const focused = useRef(false);
  const busy = useRef(false);
  const handler = useRef(onAnswer);
  useEffect(() => {
    handler.current = onAnswer;
  }, [onAnswer]);

  const read = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const text = await Clipboard.getStringAsync().catch(() => '');
      const prompt = buildMealPrompt();
      if (!clipboardMealAnswer(text, prompt)) return;
      useMealDraft.getState().set({ promptCopiedAt: null, pasted: text });
      handler.current(text);
    } finally {
      busy.current = false;
    }
  }, []);

  const check = useCallback(() => {
    const copiedAt = useMealDraft.getState().promptCopiedAt;
    if (!focused.current || !copiedAt || Date.now() - copiedAt > WINDOW_MS) return;
    const pref = useSettings.getState().clipboardAccess;
    if (pref === 'never') return;
    if (pref === 'ask') return setAsking(true);
    setTimeout(() => void read(), READ_DELAY_MS);
  }, [read]);

  // Returning from the AI app.
  useEffect(() => {
    let prev = AppState.currentState;
    const sub = AppState.addEventListener('change', (next) => {
      if (prev !== 'active' && next === 'active') check();
      prev = next;
    });
    return () => sub.remove();
  }, [check]);

  // Screen (re)gains focus — also covers Android killing the app meanwhile.
  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      check();
      return () => {
        focused.current = false;
      };
    }, [check]),
  );

  const answer = (choice: 'allow' | 'later' | 'never') => {
    setAsking(false);
    if (choice === 'later') return useMealDraft.getState().set({ promptCopiedAt: null });
    useSettings.getState().set({ clipboardAccess: choice });
    if (choice === 'allow') setTimeout(() => void read(), READ_DELAY_MS);
  };

  return (
    <Sheet visible={asking && access === 'ask'} onClose={() => answer('later')} title={t('Read clipboard for AI answers?')}>
      <Text color="textSecondary">
        {t('When you come back from the AI chat, Kubat can pick up its answer from your clipboard and open the review screen. Nothing is saved until you confirm. You can change this in Profile → Preferences.')}
      </Text>
      <View style={{ gap: spacing.sm }}>
        <Button title={t('Allow')} onPress={() => answer('allow')} large />
        <Button title={t('Not now')} variant="secondary" onPress={() => answer('later')} />
        <Button title={t('Never')} variant="ghost" onPress={() => answer('never')} />
      </View>
    </Sheet>
  );
}
