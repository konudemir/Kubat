import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Button, Chip, Icon, NumberCell, PressableScale, Sheet, Text } from '@/components';
import { clampProfile } from '@/features/burn/logic/calc';
import { burnedSoFar, hourOn, MAX_STEPS, projectDay, usualSteps } from '@/features/burn/logic/projection';
import { useBaseProfile, useWorkoutEntries } from '@/features/burn/useBurnBase';
import type { Macros } from '@/features/diet/types';
import { useNow } from '@/features/drinks/useNow';
import { haptic } from '@/lib/haptics';
import { t } from '@/lib/i18n';
import { useSettings } from '@/lib/settings';
import { groupNumber, parseDecimal } from '@/lib/units';
import { control, icon, radius, spacing, useTheme } from '@/theme';
import { CalorieHero } from './CalorieHero';

const STEP_CHOICES = [3000, 5000, 8000, 10000, 12000, 15000];

/** The calorie card (Today, Diet, Calendar → Day) with two views: burned and eaten (default) or calories left. The small button on top switches. */
export function CalorieCard({ day, today, total, onPress }: { day: string; today: string; total: Macros; onPress?: () => void }) {
  const targets = useSettings((s) => s.targets);
  const view = useSettings((s) => s.calorieView);
  const own = useSettings((s) => s.dailySteps);
  const activity = useSettings((s) => s.body.activity);
  const set = useSettings((s) => s.set);
  const base = useBaseProfile();
  const entries = useWorkoutEntries(day);
  const now = useNow();
  const [editing, setEditing] = useState(false);

  const steps = usualSteps(own, activity);
  const burnView = view === 'burn';
  const projection = useMemo(() => projectDay(clampProfile(base.profile), steps, entries, total.calories), [base.profile, steps, entries, total.calories]);

  return (
    <View style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm }}>
        {burnView ? (
          <SmallButton icon="footprints" label={t('~{n} steps a day', { n: groupNumber(steps) })} hint={t('Change your usual steps')} onPress={() => setEditing(true)} />
        ) : (
          <View />
        )}
        <SmallButton
          icon="swap"
          label={burnView ? t('Calories left') : t('Burned')}
          hint={burnView ? t('Show calories left') : t('Show burned calories')}
          onPress={() => set({ calorieView: burnView ? 'left' : 'burn' })}
        />
      </View>
      <CalorieHero
        enterIndex={0}
        total={total}
        targets={targets}
        onPress={onPress}
        burn={burnView ? { ...projection, soFar: burnedSoFar(projection, hourOn(day, today, new Date(now))), past: day < today, typical: base.missing.length > 0 } : undefined}
      />
      <StepsSheet visible={editing} steps={steps} onClose={() => setEditing(false)} onSave={(n) => set({ dailySteps: n })} />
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

function StepsSheet({ visible, steps, onClose, onSave }: { visible: boolean; steps: number; onClose: () => void; onSave: (n: number) => void }) {
  // null = untouched since opening: show the saved number
  const [text, setText] = useState<string | null>(null);
  const parsed = text === null ? steps : parseDecimal(text);
  const value = parsed === null ? null : Math.round(parsed);
  const valid = value !== null && value >= 0 && value <= MAX_STEPS;
  const close = () => {
    setText(null);
    onClose();
  };
  return (
    <Sheet visible={visible} onClose={close} title={t('Your usual steps')} subtitle={t('About how many steps you take on a normal day')}>
      <NumberCell width="100%" decimal={false} value={text ?? String(steps)} placeholder="0" accessibilityLabel={t('Steps')} onChangeText={setText} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {STEP_CHOICES.map((n) => (
          <Chip key={n} small label={groupNumber(n)} selected={value === n} onPress={() => setText(String(n))} />
        ))}
      </View>
      <Text size="xs" color="textSecondary">
        {t('Kubat does not count your steps, it uses this number for every day. Workouts you log are added on top.')}
      </Text>
      <Button
        title={t('Save')}
        disabled={!valid}
        onPress={() => {
          if (!valid) return;
          onSave(value);
          close();
        }}
      />
    </Sheet>
  );
}
