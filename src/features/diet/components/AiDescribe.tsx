import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, View } from 'react-native';

import { Button, Card, Icon, Input, ListItem, Rows, Sheet, ShimmerCard, Text } from '@/components';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { toast } from '@/lib/toast';
import { control, font, icon, radius, spacing, useTheme } from '@/theme';
import { aiAppName, aiAppUrl, AI_APPS, type AiApp } from '../logic/aiApps';
import { buildMealPrompt, ingredientLines } from '../logic/prompt';
import { useFoods } from '../api/queries';
import { parseMealJson } from '../logic/parse';
import { useMealDraft } from '../state/draft';
import { ClipboardWatcher } from './ClipboardWatcher';
import { requestAiMeal, usePremium } from '@/features/premium/api';
import { aiErrorMessage } from '@/features/premium/logic';
import { useConsents } from '@/features/legal/api';
import { AiNoticeSheet } from '@/features/legal/components/AiNoticeSheet';
import { legalLang, lt } from '@/features/legal/lang';
import { t, tk, tp } from '@/lib/i18n';

/** Current time (outside render, for the copy handler). */
const nowMs = () => Date.now();

/** Toast after copying the prompt (the food is described in the AI chat). */
export const COPIED_TOAST = tk('Prompt copied, paste it and describe your meal');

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
  // My ingredients ride along in the prompt; the AI uses one only when the meal mentions it.
  const ingredients = useFoods().data ?? [];
  const listed = ingredientLines(ingredients).length;

  /** Premium: built-in AI returns the JSON directly, then the same parse -> review path. */
  const logWithAi = async (acknowledged = false) => {
    if (!draft.description.trim()) return toast.error(t('Describe your meal first'));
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
    const prompt = buildMealPrompt(undefined, ingredients);
    await Clipboard.setStringAsync(prompt);
    draft.set({ promptCopiedAt: nowMs() });
    setCopied(true);
    return prompt;
  };

  const copyPrompt = async () => {
    await copy();
    toast.info(t(COPIED_TOAST));
  };

  /** Always copies too: if the app ignores the prefill (or has none, like Gemini), paste works. */
  const openIn = async (app: AiApp) => {
    setPicker(false);
    const prompt = await copy();
    const meta = AI_APPS.find((a) => a.id === app);
    try {
      await Linking.openURL(aiAppUrl(app, prompt));
      toast.info(meta?.prefill ? t('Prompt copied. If {app} didn’t fill it in, paste it and describe your meal', { app: aiAppName(app) }) : t(COPIED_TOAST));
    } catch {
      toast.error(`${t('Couldn’t open {app}.', { app: aiAppName(app) })} ${t(COPIED_TOAST)}`);
    }
  };

  const pasteAnswer = async () => {
    const text = await Clipboard.getStringAsync();
    if (!text.trim()) return toast.error(t('Clipboard is empty'));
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
          toast.info(t('Found the AI answer on your clipboard'));
          parse(text);
        }}
      />
      {premium ? (
        <Card style={{ gap: spacing.md }}>
          <Text weight="semibold">{t('Fastest: describe it here (Premium)')}</Text>
          <Input
            value={draft.description}
            onChangeText={(tv) => draft.set({ description: tv })}
            placeholder={t('e.g. 2 scrambled eggs, 2 slices sourdough with butter, black coffee')}
            multiline
            style={{ minHeight: control.lg * 2 - spacing.lg, textAlignVertical: 'top' }}
          />
          <Button title={t('Log with AI')} icon="sparkles" onPress={() => void logWithAi()} loading={aiBusy} disabled={reading} large />
          {aiError ? (
            <Text size="sm" color="danger">
              {aiError}
            </Text>
          ) : null}
          <Text size="xs" color="textSecondary">
            {t('Describe several meals at once if you like. You can tick “Save as regular meal” for each on the next screen.')}
          </Text>
        </Card>
      ) : null}
      <Card style={{ gap: spacing.lg }}>
        <Text weight="semibold">{premium ? t('Or step by step with any AI chat') : t('Step by step')}</Text>
        <Step n={1} done={copied} title={t('Copy the prompt')} body={t('It tells the AI exactly how to answer so Kubat can read it.')}>
          <Button title={copied ? t('Copied — copy again') : t('Copy AI prompt')} icon={copied ? 'check' : 'copy'} variant={copied ? 'secondary' : 'primary'} onPress={() => void copyPrompt()} large />
          <Text size="xs" color="textSecondary">
            {listed
              ? tp(listed, 'Includes your {n} saved ingredient. Mention it (e.g. “2 slices of my cheese”) and the AI uses its exact values.', 'Includes your {n} saved ingredients. Mention one (e.g. “2 slices of my cheese”) and the AI uses its exact values.')
              : t('Tip: save brand products as ingredients (tick “Save ingredient” on the next screen) and the AI will use their exact values next time.')}
          </Text>
        </Step>
        <Step n={2} title={t('Open your AI chat and paste it')} body={t('Then describe what you ate, with amounts if you know them.')}>
          <Button title={t('Open the AI app')} icon="arrow-right-circle" variant="secondary" onPress={() => setPicker(true)} />
        </Step>
        <Step n={3} title={t('Answer its question, then copy its final answer')} body={t('It asks which meals to save as regular meals. Its last reply is a block of text starting with {"meals" — copy all of it.')} />
        <Step n={4} last title={t('Come back here and paste it')} body={t('Kubat often picks it up from the clipboard by itself. If not, tap Paste.')}>
          <Button title={t('Paste the AI answer')} icon="clipboard" onPress={pasteAnswer} large disabled={reading} />
        </Step>
        <Text size="xs" color="textMuted">
          {lt(legalLang(), 'aiPasteNote')}
        </Text>
      </Card>
      <Sheet visible={picker} onClose={() => setPicker(false)} title={t('Open in AI')} subtitle={t('The prompt is copied too, in case you need to paste it.')}>
        <Rows>
          {AI_APPS.map((a) => (
            <ListItem key={a.id} icon="sparkles" title={a.name} subtitle={a.prefill ? t('Prompt filled in where the app supports it') : t('Paste the prompt when it opens')} onPress={() => void openIn(a.id)} />
          ))}
        </Rows>
        <Text size="xs" color="textMuted">
          {t('Opens the app if it’s installed, otherwise the website.')}
        </Text>
      </Sheet>
      <Card style={{ gap: spacing.md }}>
        <Text weight="semibold">{t('Or paste / type the answer here')}</Text>
        <Input
          value={draft.pasted}
          onChangeText={(tv) => draft.set({ pasted: tv })}
          placeholder={t('The AI’s answer ({"meals": …})')}
          multiline
          style={{ minHeight: control.lg + spacing.xl, textAlignVertical: 'top', fontSize: font.sm }}
        />
        <Button title={t('Review')} icon="check-check" variant="secondary" onPress={() => parse()} disabled={!draft.pasted.trim() || reading} />
        {reading ? (
          <Animated.View entering={FadeIn.duration(150)} exiting={FadeOut.duration(150)} style={{ gap: spacing.sm }}>
            <Text size="sm" color="textSecondary">
              {t('Reading your meal…')}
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

/** One numbered step: number bubble (check when done), title, explanation, optional action; a line links it to the next step. */
function Step({ n, title, body, done, last, children }: { n: number; title: string; body: string; done?: boolean; last?: boolean; children?: React.ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: spacing.md }}>
      <View style={{ alignItems: 'center' }}>
        <View style={{ width: control.sm - spacing.xs, height: control.sm - spacing.xs, borderRadius: radius.pill, backgroundColor: done ? c.success : c.accent, alignItems: 'center', justifyContent: 'center' }}>
          {done ? <Icon name="check" size={icon.sm} color={c.onAccent} /> : <Text size="sm" weight="bold" color="onAccent">{String(n)}</Text>}
        </View>
        {last ? null : <View style={{ flex: 1, width: 2, backgroundColor: c.border, marginTop: spacing.xs }} />}
      </View>
      <View style={{ flex: 1, gap: spacing.sm, paddingBottom: last ? 0 : spacing.xs }}>
        <View style={{ gap: 2 }}>
          <Text weight="semibold">{title}</Text>
          <Text size="sm" color="textSecondary">
            {body}
          </Text>
        </View>
        {children}
      </View>
    </View>
  );
}
