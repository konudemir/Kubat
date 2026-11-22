import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, View } from 'react-native';

import { Button, Card, Input, ListItem, Rows, Sheet, ShimmerCard, Text } from '@/components';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { toast } from '@/lib/toast';
import { control, font, radius, spacing, useTheme } from '@/theme';
import { aiAppName, aiAppUrl, AI_APPS, type AiApp } from '../logic/aiApps';
import { buildMealPrompt } from '../logic/prompt';
import { parseMealJson } from '../logic/parse';
import { useMealDraft } from '../state/draft';
import { ClipboardWatcher } from './ClipboardWatcher';
import { requestAiMeal, usePremium } from '@/features/premium/api';
import { aiErrorMessage } from '@/features/premium/logic';
import { useConsents } from '@/features/legal/api';
import { AiNoticeSheet } from '@/features/legal/components/AiNoticeSheet';
import { legalLang, lt } from '@/features/legal/lang';

/** Current time (outside render, for the copy handler). */
const nowMs = () => Date.now();

/** Toast after copying the prompt (the food is described in the AI chat). */
export const COPIED_TOAST = 'Prompt copied, paste it and describe your meal';

/**
 * Fuel-Log flow: copy the prompt (or open ChatGPT / Claude / Gemini with it)
 * -> describe the meal(s) in the AI chat -> it asks which meals to save ->
 * copy its final JSON -> back here (auto-read or paste) -> parse -> review.
 * Premium: describe here and "Log with AI" returns the JSON directly.
 */
export function AiDescribe() {
  const { c } = useTheme();
  const draft = useMealDraft();
  const [error, setError] = useState<{ message: string; raw: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [reading, setReading] = useState(false);
  const premium = usePremium();
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [picker, setPicker] = useState(false);
  const consents = useConsents();
  const [notice, setNotice] = useState(false);

  /** Premium: built-in AI returns the JSON directly, then the same parse -> review path. */
  const logWithAi = async (acknowledged = false) => {
    if (!draft.description.trim()) return toast.error('Describe your meal first');
    // First use: one-time notice that the meal text goes to Anthropic (stored in consents).
    if (!acknowledged && !consents.status?.aiNotice) return setNotice(true);
    setAiBusy(true);
    setAiError(null);
    try {
      const r = await requestAiMeal(draft.description.trim());
      if (!r.ok) return setAiError(aiErrorMessage(r.code, r.message));
      draft.set({ pasted: r.text });
      parse(r.text);
    } catch {
      setAiError(aiErrorMessage('ai_error'));
    } finally {
      setAiBusy(false);
    }
  };

  const copy = async () => {
    const prompt = buildMealPrompt();
    await Clipboard.setStringAsync(prompt);
    draft.set({ promptCopiedAt: nowMs() });
    setCopied(true);
    return prompt;
  };

  const copyPrompt = async () => {
    await copy();
    toast.info(COPIED_TOAST);
  };

  /** Always copies too: if the app ignores the prefill (or has none, like Gemini), paste works. */
  const openIn = async (app: AiApp) => {
    setPicker(false);
    const prompt = await copy();
    const meta = AI_APPS.find((a) => a.id === app);
    try {
      await Linking.openURL(aiAppUrl(app, prompt));
      toast.info(meta?.prefill ? `Prompt copied. If ${aiAppName(app)} didn't fill it in, paste it and describe your meal` : COPIED_TOAST);
    } catch {
      toast.error(`Couldn't open ${aiAppName(app)}. ${COPIED_TOAST}`);
    }
  };

  const pasteAnswer = async () => {
    const text = await Clipboard.getStringAsync();
    if (!text.trim()) return toast.error('Clipboard is empty');
    draft.set({ pasted: text });
    parse(text);
  };

  const parse = (text = draft.pasted) => {
    const r = parseMealJson(text);
    if (!r.ok) {
      setError({ message: r.error, raw: r.raw });
      return;
    }
    setError(null);
    draft.set({ promptCopiedAt: null });
    draft.loadMeals(r.meals);
    if (!useMealDraft.getState().title.trim()) draft.set({ title: draft.description.trim().slice(0, 60) });
    r.warnings.forEach((w) => toast.info(w));
    // short "reading your meal…" moment, then the items pop in on the review screen
    setReading(true);
    setTimeout(() => {
      setReading(false);
      router.push({ pathname: '/diet/review', params: { fresh: '1' } });
    }, 750);
  };

  return (
    <View style={{ gap: spacing.lg }}>
      <AiNoticeSheet visible={notice} onClose={() => setNotice(false)} onAccepted={() => void logWithAi(true)} />
      <ClipboardWatcher
        onAnswer={(text) => {
          toast.info('Found the AI answer on your clipboard');
          parse(text);
        }}
      />
      {premium ? (
        <Card style={{ gap: spacing.md }}>
          <Text weight="semibold">Describe your meal</Text>
          <Input
            value={draft.description}
            onChangeText={(t) => draft.set({ description: t })}
            placeholder="e.g. 2 scrambled eggs, 2 slices sourdough with butter, black coffee"
            multiline
            style={{ minHeight: control.lg * 2 - spacing.lg, textAlignVertical: 'top' }}
          />
          <Button title="Log with AI" icon="sparkles" onPress={() => void logWithAi()} loading={aiBusy} disabled={reading} large />
          {aiError ? (
            <Text size="sm" color="danger">
              {aiError}
            </Text>
          ) : null}
          <Text size="xs" color="textSecondary">
            Describe several meals at once if you like. You can tick &quot;Save as regular meal&quot; for each on the next screen.
          </Text>
        </Card>
      ) : null}
      <Card style={{ gap: spacing.md }}>
        <Text weight="semibold">{premium ? 'Or use any AI chat' : 'Log with an AI chat'}</Text>
        <Text size="sm" color="textSecondary">
          Describe your meal in the chat. The AI estimates it, asks which meals to save as regular meals, then gives you a final answer to copy back here.
        </Text>
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <Button title={copied ? 'Copy again' : 'Copy AI prompt'} icon="copy" variant={premium ? 'secondary' : 'primary'} onPress={() => void copyPrompt()} style={{ flex: 1 }} />
          <Button title="Open in AI" icon="arrow-right-circle" variant="secondary" onPress={() => setPicker(true)} style={{ flex: 1 }} />
        </View>
        <Text size="xs" color="textMuted">
          {lt(legalLang(), 'aiPasteNote')}
        </Text>
      </Card>
      <Sheet visible={picker} onClose={() => setPicker(false)} title="Open in AI" subtitle="The prompt is copied too, in case you need to paste it.">
        <Rows>
          {AI_APPS.map((a) => (
            <ListItem key={a.id} icon="sparkles" title={a.name} subtitle={a.prefill ? 'Prompt filled in where the app supports it' : 'Paste the prompt when it opens'} onPress={() => void openIn(a.id)} />
          ))}
        </Rows>
        <Text size="xs" color="textMuted">
          Opens the app if it&apos;s installed, otherwise the website.
        </Text>
      </Sheet>
      <Card style={{ gap: spacing.md }}>
        <Text weight="semibold">Paste the AI answer</Text>
        <Button title="Paste from clipboard" icon="clipboard" variant="secondary" onPress={pasteAnswer} />
        <Input
          value={draft.pasted}
          onChangeText={(t) => draft.set({ pasted: t })}
          placeholder="…or paste / type the JSON here"
          multiline
          style={{ minHeight: control.lg + spacing.xl, textAlignVertical: 'top', fontSize: font.sm }}
        />
        <Button title="Review" icon="check-check" variant="secondary" onPress={() => parse()} disabled={!draft.pasted.trim() || reading} />
        {reading ? (
          <Animated.View entering={FadeIn.duration(150)} exiting={FadeOut.duration(150)} style={{ gap: spacing.sm }}>
            <Text size="sm" color="textSecondary">
              Reading your meal…
            </Text>
            <ShimmerCard lines={3} height={96} />
          </Animated.View>
        ) : null}
        {error ? (
          <View style={{ gap: spacing.sm, backgroundColor: c.dangerSoft, borderRadius: radius.sm, padding: spacing.md }}>
            <Text color="danger" weight="semibold">
              {error.message}
            </Text>
            <Text size="xs" color="textSecondary" selectable numberOfLines={12}>
              {error.raw}
            </Text>
          </View>
        ) : null}
      </Card>
    </View>
  );
}
