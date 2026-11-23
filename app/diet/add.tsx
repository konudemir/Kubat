import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Chip, ChipRow, Icon, PressableScale, Screen, Text, type IconName } from '@/components';
import { logMeal } from '@/features/diet/api/mutations';
import { AiDescribe } from '@/features/diet/components/AiDescribe';
import { FoodSearch } from '@/features/diet/components/FoodSearch';
import { QuickMacrosSheet } from '@/features/diet/components/QuickMacrosSheet';
import { useMealDraft } from '@/features/diet/state/draft';
import { MEAL_SLOTS, slotLabel } from '@/features/diet/types';
import { formatDayLabel, today } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { toast } from '@/lib/toast';
import { control, icon, radius, spacing, useTheme } from '@/theme';
import { t } from '@/lib/i18n';

/** Log food: search first; AI (describe / copy-paste), quick add and manual entry as entry points. */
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
      <Stack.Screen options={{ title: `${slotLabel(draft.slot)} · ${formatDayLabel(day)}` }} />
      <Screen>
        <ChipRow>
          {MEAL_SLOTS.map((s) => (
            <Chip key={s} label={slotLabel(s)} selected={draft.slot === s} onPress={() => draft.set({ slot: s })} />
          ))}
        </ChipRow>
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <Action icon="sparkles" label={t('Describe with AI|tile')} active={mode === 'ai'} onPress={() => setMode(mode === 'ai' ? 'search' : 'ai')} />
          <Action icon="zap" label={t('Quick add')} onPress={() => setQuick(true)} />
          <Action icon="pencil" label={t('Manual')} onPress={manual} />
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

function Action({ icon: name, label, onPress, active }: { icon: IconName; label: string; onPress: () => void; active?: boolean }) {
  const { c } = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: !!active }}
      style={{ flex: 1, minHeight: control.lg + spacing.sm, borderRadius: radius.md, backgroundColor: active ? c.text : c.surface, alignItems: 'center', justifyContent: 'center', gap: spacing.xs, paddingVertical: spacing.sm, paddingHorizontal: spacing.xs }}>
      <Icon name={name} size={icon.md} color={active ? c.bg : c.text} />
      <Text size="xs" weight="semibold" color={active ? 'bg' : 'text'} numberOfLines={1} align="center">
        {label}
      </Text>
    </PressableScale>
  );
}
