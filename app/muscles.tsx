import { Stack } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Card, Chip, Label, NumberCell, Screen, Segmented, Text } from '@/components';
import { Body3D } from '@/features/muscles/components/Body3D';
import { MuscleGaps } from '@/features/muscles/components/MuscleGaps';
import { LevelLegend, MuscleDetail, MuscleList } from '@/features/muscles/components/MuscleParts';
import { MuscleScience } from '@/features/muscles/components/MuscleScience';
import { periodDays, type MapPeriod, type MuscleScore } from '@/features/muscles/logic/stimulus';
import type { BodyMuscle } from '@/features/muscles/logic/regions';
import { useMuscleScores } from '@/features/muscles/useMuscleScores';
import { addDays } from '@/lib/dates';
import { t, tp } from '@/lib/i18n';
import { useToday } from '@/lib/useToday';
import { spacing } from '@/theme';

const VIEWS = [
  { deg: 0, get label() { return t('Front'); } },
  { deg: 90, get label() { return t('Side'); } },
  { deg: 180, get label() { return t('Back|body'); } },
];

/** Muscle map: a turnable 3D body lit up by how much each muscle was trained in the chosen period. */
export default function MuscleMapScreen() {
  const end = useToday();
  const [period, setPeriod] = useState<MapPeriod>('week');
  const [customText, setCustomText] = useState('14');
  const days = periodDays(period, Number(customText.replace(',', '.')));
  const start = addDays(end, -(days - 1));
  const { scores, levels, empty, loading } = useMuscleScores(start, end, { days });
  const [selected, setSelected] = useState<BodyMuscle | null>(null);
  const [target, setTarget] = useState({ deg: 0, n: 0 });
  const picked = scores.find((s) => s.muscle === selected);
  const pick = (s: MuscleScore) => {
    setSelected(s.muscle);
    setTarget((p) => ({ deg: FACING[s.muscle], n: p.n + 1 }));
  };

  return (
    <>
      <Stack.Screen options={{ title: t('Muscle map') }} />
      <Screen>
        <Segmented<MapPeriod>
          value={period}
          onChange={setPeriod}
          options={[
            { value: 'week', label: t('Week') },
            { value: 'month', label: t('Month') },
            { value: 'year', label: t('Year') },
            { value: 'custom', label: t('Days') },
          ]}
        />
        {period === 'custom' ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
            <Label>{t('Last')}</Label>
            <NumberCell value={customText} onChangeText={setCustomText} decimal={false} width={80} accessibilityLabel={t('Number of days')} />
            <Text color="textSecondary">{tp(days, '{n} day', '{n} days', { n: days })}</Text>
          </View>
        ) : null}
        <Card style={{ gap: spacing.md }}>
          <Text size="xs" color="textSecondary" style={{ textAlign: 'center' }}>
            {t('Drag sideways to turn the body · tap a muscle')}
          </Text>
          <Body3D levels={empty ? {} : levels} height={440} target={target} selected={selected} onSelect={(m) => setSelected(m === selected ? null : m)} />
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: spacing.sm }}>
            {VIEWS.map((v) => (
              <Chip key={v.deg} small label={v.label} onPress={() => setTarget((p) => ({ deg: v.deg, n: p.n + 1 }))} />
            ))}
          </View>
          <LevelLegend />
          {empty && !loading ? (
            <Text size="sm" color="textSecondary" style={{ textAlign: 'center' }}>
              {t('No finished workouts in this period yet.')}
            </Text>
          ) : null}
        </Card>
        {picked ? <MuscleDetail score={picked} /> : null}
        {empty ? null : <MuscleGaps scores={scores} onPick={pick} />}
        <MuscleList scores={scores} onPick={pick} />
        <MuscleScience />
      </Screen>
    </>
  );
}

/** Which way to turn the body to show a muscle picked from the list. */
const FACING: Record<BodyMuscle, number> = {
  upperChest: 0, chest: 0, frontDelts: 20, sideDelts: 70, rearDelts: 180, biceps: 20, triceps: 180, forearms: 0,
  traps: 180, midBack: 180, lats: 160, lowerBack: 180, abs: 0, obliques: 30, glutes: 180, abductors: 90,
  adductors: 20, quads: 0, hamstrings: 180, calves: 180, neck: 0,
};
