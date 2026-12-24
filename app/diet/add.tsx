import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Icon, PressableScale, Screen, Text, type IconName } from '@/components';
import { logMeal } from '@/features/diet/api/mutations';
import { AiDescribe } from '@/features/diet/components/AiDescribe';
import { FoodSearch } from '@/features/diet/components/FoodSearch';
import { QuickMacrosSheet } from '@/features/diet/components/QuickMacrosSheet';
import { useMealDraft } from '@/features/diet/state/draft';
import { formatDayLabel, today } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { toast } from '@/lib/toast';
import { control, icon, radius, spacing, useTheme } from '@/theme';
import { t } from '@/lib/i18n';
import { router } from '@/lib/nav';

/** Log food: first a clear choice of how (AI chat with numbered steps, my foods, just calories, by hand), then that way. */
export default function AddMeal() {
  const draft = useMealDraft();
  const params = useLocalSearchParams<{ mode?: string }>();
  // Opened without a fresh draft (deep link / cleared draft): log to today.
  useEffect(() => {
    if (!useMealDraft.getState().date) useMealDraft.getState().set({ date: today() });
  }, []);
  // "Describe with AI" is the default way in (from every entry point, + button included); ?mode=search opens food search.
  const [mode, setMode] = useState<'search' | 'ai'>(() => (params.mode === 'search' ? 'search' : 'ai'));
  const [quick, setQuick] = useState(false);
  const day = draft.date || today();

  const manual = () => {
    draft.loadItems([{ name: draft.description.trim() || '', amount: '', calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 }]);
    router.push('/diet/review');
  };

  return (
    <>
      <Stack.Screen options={{ title: t('Log meal · {day}', { day: formatDayLabel(day) }) }} />
      <Screen>
        <Text size="lg" weight="semibold">
          {t('How do you want to log it?')}
        </Text>
        <View style={{ gap: spacing.sm }}>
          <Choice
            icon="sparkles"
            title={t('With an AI chat')}
            sub={t('Describe what you ate to ChatGPT, Claude or Gemini. It does the numbers.')}
            active={mode === 'ai'}
            onPress={() => setMode('ai')}
          />
          <Choice icon="barcode" title={t('Scan a barcode')} sub={t('Packaged food: the label’s numbers, from Open Food Facts')} onPress={() => router.push('/diet/scan')} />
          <Choice icon="search" title={t('Pick from my foods')} sub={t('Recent meals, favorites, saved meals and ingredients')} active={mode === 'search'} onPress={() => setMode('search')} />
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Choice compact icon="zap" title={t('Just calories')} sub={t('Type kcal and macros')} onPress={() => setQuick(true)} />
            <Choice compact icon="pencil" title={t('Enter it myself')} sub={t('Each ingredient and its amount')} onPress={manual} />
          </View>
        </View>
        {mode === 'ai' ? <AiDescribe /> : <FoodSearch day={day} slot={draft.slot} />}
      </Screen>
      <QuickMacrosSheet
        visible={quick}
        onClose={() => setQuick(false)}
        onAdd={(item) => {
          logMeal({ date: day, slot: draft.slot, title: item.name, items: [item], source: 'manual' });
          setQuick(false);
          haptic.success();
          toast.success(t('Logged {kcal} kcal · {day}', { kcal: Math.round(item.calories), day: formatDayLabel(day) }));
          router.back();
        }}
      />
    </>
  );
}

/** One way to log: big row with an icon, a title and what it does. Selected = inverted. */
function Choice({ icon: name, title, sub, onPress, active, compact }: { icon: IconName; title: string; sub: string; onPress: () => void; active?: boolean; compact?: boolean }) {
  const { c } = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ selected: !!active }}
      style={{
        flex: compact ? 1 : undefined,
        flexDirection: compact ? 'column' : 'row',
        alignItems: compact ? 'flex-start' : 'center',
        gap: compact ? spacing.xs : spacing.md,
        minHeight: control.lg + spacing.sm,
        borderRadius: radius.md,
        backgroundColor: active ? c.text : c.surface,
        padding: spacing.md,
      }}>
      <Icon name={name} size={icon.md} color={active ? c.bg : c.accent} />
      <View style={{ flex: compact ? undefined : 1, gap: 2 }}>
        <Text weight="semibold" color={active ? 'bg' : 'text'}>
          {title}
        </Text>
        <Text size="xs" color={active ? 'bg' : 'textSecondary'}>
          {sub}
        </Text>
      </View>
      {!compact ? <Icon name={active ? 'check' : 'chevron-right'} size={icon.sm} color={active ? c.bg : c.textMuted} /> : null}
    </PressableScale>
  );
}
