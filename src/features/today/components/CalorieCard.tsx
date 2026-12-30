import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Icon, PressableScale, Text } from '@/components';
import { clampProfile } from '@/features/burn/logic/calc';
import { projectDay, usualSteps } from '@/features/burn/logic/projection';
import { useBaseProfile, useWorkoutEntries } from '@/features/burn/useBurnBase';
import type { Macros } from '@/features/diet/types';
import { StepsSheet } from '@/features/steps/StepsSheet';
import { useMeasuredSteps } from '@/features/steps/useMeasuredSteps';
import { haptic } from '@/lib/haptics';
import { t } from '@/lib/i18n';
import { useSettings } from '@/lib/settings';
import { groupNumber } from '@/lib/units';
import { control, icon, radius, spacing, useTheme } from '@/theme';
import { CalorieHero } from './CalorieHero';

/** The calorie card (Today, Diet, Calendar → Day) with two views: the day's deficit (default) or calories left. The small button on top switches. */
export function CalorieCard({ day, today, total, onPress }: { day: string; today: string; total: Macros; onPress?: () => void }) {
  const targets = useSettings((s) => s.targets);
  const view = useSettings((s) => s.calorieView);
  const own = useSettings((s) => s.dailySteps);
  const activity = useSettings((s) => s.body.activity);
  const set = useSettings((s) => s.set);
  const base = useBaseProfile();
  const entries = useWorkoutEntries(day);
  const [editing, setEditing] = useState(false);

  const burnView = view === 'burn';
  const usual = usualSteps(own, activity);
  const measured = useMeasuredSteps(day, today, burnView);
  const steps = measured ?? usual;
  const stepsLabel =
    measured === null ? t('~{n} steps a day', { n: groupNumber(usual) }) : day === today ? t('{n} steps today', { n: groupNumber(measured) }) : t('{n} steps', { n: groupNumber(measured) });
  const projection = useMemo(() => projectDay(clampProfile(base.profile), steps, entries, total.calories), [base.profile, steps, entries, total.calories]);

  return (
    <View style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm }}>
        {burnView ? (
          <SmallButton icon="footprints" label={stepsLabel} hint={t('Change your usual steps')} onPress={() => setEditing(true)} />
        ) : (
          <View />
        )}
        <SmallButton
          icon="swap"
          label={burnView ? t('Calories left') : t('Deficit')}
          hint={burnView ? t('Show calories left') : t('Show the day\'s deficit')}
          onPress={() => set({ calorieView: burnView ? 'left' : 'burn' })}
        />
      </View>
      <CalorieHero
        enterIndex={0}
        total={total}
        targets={targets}
        onPress={onPress}
        burn={burnView ? { ...projection, past: day < today, typical: base.missing.length > 0 } : undefined}
      />
      <StepsSheet visible={editing} steps={usual} onClose={() => setEditing(false)} onSave={(n) => set({ dailySteps: n })} />
    </View>
  );
}

function SmallButton({ icon: name, label, hint, onPress }: { icon: 'footprints' | 'swap'; label: string; hint: string; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={hint}
      hitSlop={spacing.sm}
      onPress={() => {
        haptic.select();
        onPress();
      }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, flexShrink: 1, minHeight: control.xs, paddingHorizontal: spacing.md, borderRadius: radius.pill, backgroundColor: c.surface }}>
      <Icon name={name} size={icon.sm} tone="textSecondary" />
      <Text size="xs" weight="semibold" color="textSecondary" numberOfLines={1} style={{ flexShrink: 1 }}>
        {label}
      </Text>
    </PressableScale>
  );
}
