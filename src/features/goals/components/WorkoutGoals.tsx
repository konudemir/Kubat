import { Switch, View } from 'react-native';

import { Card, IconButton, Num, Text } from '@/components';
import { t } from '@/lib/i18n';
import { useSettings } from '@/lib/settings';
import { spacing, useTheme } from '@/theme';
import { recommendedWorkoutsPerWeek } from '../logic';
import { useGoals } from '../useGoals';

function Stepper({ title, note, noteOk, value, onChange, fewer, more }: { title: string; note?: string; noteOk?: boolean; value: number; onChange: (n: number) => void; fewer: string; more: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
      <View style={{ flex: 1 }}>
        <Text>{title}</Text>
        {note ? (
          <Text size="xs" color={noteOk ? 'success' : 'textSecondary'}>
            {note}
          </Text>
        ) : null}
      </View>
      <IconButton icon="minus" soft label={fewer} disabled={value <= 1} onPress={() => onChange(Math.max(1, value - 1))} />
      <Num value={String(value)} size="xl" />
      <IconButton icon="plus" soft label={more} disabled={value >= 14} onPress={() => onChange(Math.min(14, value + 1))} />
    </View>
  );
}

/**
 * Goals → Workouts: the weekly workout goal, and the "Track core workouts separately" switch
 * (off by default). On = the calendar ring splits its workout third (normal + core) and the
 * weekly goal becomes two goals: gym workouts and core workouts.
 */
export function WorkoutGoals() {
  const { c } = useTheme();
  const goals = useGoals();
  const set = useSettings((s) => s.set);
  const goal = useSettings((s) => s.body.goal);
  const rec = recommendedWorkoutsPerWeek(goal);
  const split = goals.splitCore;
  return (
    <Card style={{ gap: spacing.md }}>
      <Stepper
        title={split ? t('Gym workouts per week') : t('Workouts per week')}
        note={goals.workoutsPerWeek === rec ? t('Recommended') : t('Recommended: {n}', { n: rec })}
        noteOk={goals.workoutsPerWeek === rec}
        value={goals.workoutsPerWeek}
        onChange={(n) => set({ workoutsPerWeek: n })}
        fewer={t('Fewer workouts')}
        more={t('More workouts')}
      />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <View style={{ flex: 1 }}>
          <Text>{t('Track core workouts separately')}</Text>
          <Text size="xs" color="textSecondary">
            {t('A workout where more than half of the sets train the core, or one named Core or Abs, counts as a core workout. You can change it on the workout page. On: its own weekly goal and its own piece of the calendar ring.')}
          </Text>
        </View>
        <Switch
          value={split}
          onValueChange={(v) => set({ splitCore: v })}
          trackColor={{ true: c.accent, false: c.border }}
          thumbColor={c.white}
          accessibilityLabel={t('Track core workouts separately')}
        />
      </View>
      {split ? (
        <Stepper title={t('Core workouts per week')} value={goals.coreWorkoutsPerWeek} onChange={(n) => set({ coreWorkoutsPerWeek: n })} fewer={t('Fewer core workouts')} more={t('More core workouts')} />
      ) : null}
    </Card>
  );
}
