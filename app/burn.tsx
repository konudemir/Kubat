import { Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Icon, Num, Screen, Segmented, Text } from '@/components';
import { ActivitiesCard } from '@/features/burn/components/ActivitiesCard';
import { ActivitySheet, type SheetState } from '@/features/burn/components/ActivitySheet';
import { ProfileCard } from '@/features/burn/components/ProfileCard';
import { HowItWorksCard, ResultCard } from '@/features/burn/components/ResultCard';
import { StepsCard } from '@/features/burn/components/StepsCard';
import { clampProfile, summarize, type BurnProfile, type Entry, type StepPace } from '@/features/burn/logic/calc';
import { useBaseProfile, useWorkoutEntries } from '@/features/burn/useBurnBase';
import { addDays } from '@/lib/dates';
import { t, tp } from '@/lib/i18n';
import { useSettings } from '@/lib/settings';
import { groupNumber } from '@/lib/units';
import { useToday } from '@/lib/useToday';
import { icon, spacing, useTheme } from '@/theme';

/**
 * Calories burned calculator: a standalone helper. Everything lives in this
 * screen's state; nothing is written to the account or the device.
 */
export default function BurnScreen() {
  const { c } = useTheme();
  const units = useSettings((s) => s.units);
  const tv = useToday();
  const [dayChoice, setDayChoice] = useState<'today' | 'yesterday'>('today');
  const day = dayChoice === 'today' ? tv : addDays(tv, -1);

  const base = useBaseProfile();
  const [override, setOverride] = useState<Partial<BurnProfile>>({});
  const profile = useMemo(() => clampProfile({ ...base.profile, ...override }), [base.profile, override]);

  const [steps, setSteps] = useState(0);
  const [pace, setPace] = useState<StepPace>('normal');
  const [added, setAdded] = useState<Entry[]>([]);
  /** edits to logged workouts; null = left out */
  const [workoutEdits, setWorkoutEdits] = useState<Record<string, Entry | null>>({});
  const logged = useWorkoutEntries(day);
  const entries = useMemo(() => {
    const fromLog = logged.flatMap((w) => {
      const edit = workoutEdits[w.workoutId!];
      return edit === null ? [] : [edit ?? w];
    });
    return [...fromLog, ...added];
  }, [logged, workoutEdits, added]);
  const summary = useMemo(() => summarize(profile, steps, pace, entries), [profile, steps, pace, entries]);
  const [sheet, setSheet] = useState<SheetState>(null);

  const save = (e: Entry) => {
    if (e.workoutId) setWorkoutEdits((m) => ({ ...m, [e.workoutId!]: e }));
    else setAdded((list) => (list.some((x) => x.key === e.key) ? list.map((x) => (x.key === e.key ? e : x)) : [...list, e]));
  };
  const remove = (e: Entry) => {
    if (e.workoutId) setWorkoutEdits((m) => ({ ...m, [e.workoutId!]: null }));
    else setAdded((list) => list.filter((x) => x.key !== e.key));
  };
  const hidden = logged.filter((w) => workoutEdits[w.workoutId!] === null).length;

  const footer = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderTopWidth: 1, borderTopColor: c.border }}>
      <Icon name="flame" size={icon.md} tone="calories" />
      <View style={{ flex: 1 }}>
        <Text size="xs" color="textSecondary">
          {t('Movement')}
        </Text>
        <Num value={`≈ ${groupNumber(summary.active)}`} unit="kcal" size="lg" />
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text size="xs" color="textSecondary">
          {t('Whole day')}
        </Text>
        <Num value={`≈ ${groupNumber(Math.round(summary.day / 10) * 10)}`} unit="kcal" size="lg" />
      </View>
    </View>
  );

  return (
    <>
      <Stack.Screen options={{ title: t('Calories burned') }} />
      <Screen footer={footer}>
        <Text color="textSecondary">{t('A quick estimate of what you burned. Just for your information: nothing here is saved or changes your goals.')}</Text>
        <ProfileCard base={base.profile} missing={base.missing} override={override} onChange={setOverride} weightUnit={units.weight} />
        <Segmented
          options={[
            { value: 'today', label: t('Today') },
            { value: 'yesterday', label: t('Yesterday') },
          ]}
          value={dayChoice}
          onChange={(v) => {
            setDayChoice(v);
            setWorkoutEdits({});
          }}
        />
        <StepsCard steps={steps} onSteps={setSteps} pace={pace} onPace={setPace} summary={summary} distanceUnit={units.distance} />
        <ActivitiesCard profile={profile} entries={entries} onEdit={(e) => setSheet({ mode: 'edit', entry: e, isNew: false })} onAdd={() => setSheet({ mode: 'pick' })} />
        {hidden > 0 ? (
          <Text size="xs" color="textSecondary" onPress={() => setWorkoutEdits({})}>
            {tp(hidden, '{n} logged workout left out · tap to bring it back', '{n} logged workouts left out · tap to bring them back')}
          </Text>
        ) : null}
        <ResultCard s={summary} />
        <HowItWorksCard />
      </Screen>
      <ActivitySheet state={sheet} onState={setSheet} profile={profile} distanceUnit={units.distance} onSave={save} onRemove={remove} />
    </>
  );
}
