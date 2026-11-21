import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Input, Label, ShimmerCard, Text } from '@/components';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { toast } from '@/lib/toast';
import { spacing, useTheme } from '@/theme';
import { buildMealPrompt } from '../logic/prompt';
import { parseMealJson } from '../logic/parse';
import { useMealDraft } from '../state/draft';
import { ClipboardWatcher } from './ClipboardWatcher';
import { requestAiMeal, usePremium } from '@/features/premium/api';
import { aiErrorMessage } from '@/features/premium/logic';

/**
 * Fuel-Log flow: describe -> copy prompt -> paste into any AI chat ->
 * copy the answer -> paste back -> parse -> review.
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

  /** Premium: built-in AI returns the JSON directly, then the same parse -> review path. */
  const logWithAi = async () => {
    if (!draft.description.trim()) return toast.error('Describe your meal first');
    setAiBusy(true);
    setAiError(null);
    try {
      const r = await requestAiMeal(draft.description.trim(), draft.slot);
      if (!r.ok) return setAiError(aiErrorMessage(r.code, r.message));
      draft.set({ pasted: r.text });
      parse(r.text);
    } catch {
      setAiError(aiErrorMessage('ai_error'));
    } finally {
      setAiBusy(false);
    }
  };

  const copyPrompt = async () => {
    await Clipboard.setStringAsync(buildMealPrompt(draft.description, draft.slot));
    draft.set({ promptCopiedAt: Date.now() });
    setCopied(true);
    toast.success('Prompt copied — paste it into ChatGPT or Claude');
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
    draft.loadItems(r.items);
    if (!draft.title.trim()) draft.set({ title: draft.description.trim().slice(0, 60) });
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
      <ClipboardWatcher
        onAnswer={(text) => {
          toast.info('Found the AI answer on your clipboard');
          parse(text);
        }}
      />
      <Card style={{ gap: spacing.md }}>
        <Label>1 · Describe your meal</Label>
        <Input
          value={draft.description}
          onChangeText={(t) => draft.set({ description: t })}
          placeholder="e.g. 2 scrambled eggs, 2 slices sourdough with butter, black coffee"
          multiline
          style={{ minHeight: 90, textAlignVertical: 'top' }}
        />
        {premium ? (
          <>
            <Button title="Log with AI" icon="sparkles-outline" onPress={() => void logWithAi()} loading={aiBusy} disabled={reading} large />
            {aiError ? (
              <Text size="sm" color="danger">
                {aiError}
              </Text>
            ) : null}
          </>
        ) : null}
        <Button
          title={copied ? 'Copy prompt again' : 'Copy AI prompt'}
          icon="copy-outline"
          variant={premium ? 'secondary' : 'primary'}
          onPress={copyPrompt}
          large={!premium}
        />
        <Text size="xs" color="textMuted">
          Paste the prompt into any AI chat, then copy its whole answer.
        </Text>
      </Card>
      <Card style={{ gap: spacing.md }}>
        <Label>2 · Paste the AI answer</Label>
        <Button title="Paste answer from clipboard" icon="clipboard-outline" variant="secondary" onPress={pasteAnswer} large />
        <Input
          value={draft.pasted}
          onChangeText={(t) => draft.set({ pasted: t })}
          placeholder="…or paste / type the JSON here"
          multiline
          style={{ minHeight: 80, textAlignVertical: 'top', fontSize: 12 }}
        />
        <Button title="Parse & review" icon="checkmark-done" onPress={() => parse()} disabled={!draft.pasted.trim() || reading} />
        {reading ? (
          <Animated.View entering={FadeIn.duration(150)} exiting={FadeOut.duration(150)} style={{ gap: spacing.sm }}>
            <Text weight="semibold" color="accent">
              Reading your meal…
            </Text>
            <ShimmerCard lines={3} height={96} />
          </Animated.View>
        ) : null}
        {error ? (
          <View style={{ gap: spacing.sm, backgroundColor: c.dangerSoft, borderRadius: 10, padding: spacing.md }}>
            <Text color="danger" weight="semibold">
              {error.message}
            </Text>
            <Text size="xs" color="textSecondary" selectable numberOfLines={12}>
              {error.raw}
            </Text>
          </View>
        ) : null}
      </Card>
      <Button
        title="Enter manually instead"
        variant="ghost"
        onPress={() => {
          draft.loadItems([{ name: draft.description.trim() || '', amount: '', calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 }]);
          router.push('/diet/review');
        }}
      />
    </View>
  );
}
