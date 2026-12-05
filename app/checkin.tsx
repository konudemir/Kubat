import { Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Card, Icon, IconButton, Label, MetricTile, Screen, SkeletonList, Text } from '@/components';
import { buildCheckin, defaultCheckinWeek } from '@/features/checkin/logic';
import { useCreatineLogs } from '@/features/creatine/api';
import { useDayFlags } from '@/features/diet/api/dayFlags';
import { useEntryItems, useWater, useWeighIns } from '@/features/diet/api/queries';
import { totalsByDay } from '@/features/diet/logic/totals';
import { dailyWeights } from '@/features/diet/logic/weight';
import { totalWorkoutGoal } from '@/features/goals/logic';
import { useGoals } from '@/features/goals/useGoals';
import { PACE_KG_PER_WEEK } from '@/features/onboarding/logic/plan';
import { MaintenanceCard } from '@/features/tdee/MaintenanceCard';
import { useWorkouts } from '@/features/workouts/api/queries';
import { addDays, formatShortDate, fromDay, startOfWeek } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { useToday } from '@/lib/useToday';
import { formatWater, groupNumber, trimNumber, weightToDisplay } from '@/lib/units';
import { icon, spacing } from '@/theme';
import { t } from '@/lib/i18n';

/** Weekly check-in: weight trend, nutrition, training and habits for one Monday–Sunday week, with takeaways. */
export default function CheckinScreen() {
  const tv = useToday();
  const [weekStart, setWeekStart] = useState(() => defaultCheckinWeek(tv));
  const weekEnd = addDays(weekStart, 6);
  const units = useSettings((s) => s.units);
  const body = useSettings((s) => s.body);
  const goals = useGoals();
  const items = useEntryItems(weekStart, weekEnd);
  const water = useWater(weekStart, weekEnd);
  const weigh = useWeighIns();
  const workouts = useWorkouts();
  const creatine = useCreatineLogs();
  const { partial } = useDayFlags();
  const isCurrent = weekStart === startOfWeek(tv);

  const c = useMemo(() => {
    const intake = new Map<string, { calories: number; protein_g: number }>();
    for (const [d, m] of totalsByDay(items.data ?? [])) intake.set(d, { calories: m.calories, protein_g: m.protein_g });
    const waterByDay = new Map<string, number>();
    for (const w of water.data ?? []) waterByDay.set(w.date, (waterByDay.get(w.date) ?? 0) + Number(w.amount_ml));
    const kind = body.goal;
    const kgPerWeek = kind === 'lose' ? -PACE_KG_PER_WEEK.lose[body.pace ?? 'steady'] : kind === 'gain' ? PACE_KG_PER_WEEK.gain[body.pace ?? 'steady'] : 0;
    return buildCheckin({
      weekStart,
      today: tv,
      intake,
      partialDays: partial,
      weights: dailyWeights((weigh.data ?? []).map((w) => ({ ...w, weight_kg: Number(w.weight_kg) }))),
      workouts: workouts.data ?? [],
      waterByDay,
      creatineDays: new Set((creatine.data ?? []).map((l) => l.date)),
      goals: { calories: goals.calories, protein_g: goals.protein_g, waterMl: goals.waterMl, workoutsPerWeek: totalWorkoutGoal(goals), onTarget: goals.onTarget },
      goal: { kind, kgPerWeek },
    });
  }, [items.data, water.data, weigh.data, workouts.data, creatine.data, partial, weekStart, tv, goals, body]);

  const w = (kg: number) => trimNumber(weightToDisplay(kg, units.weight), 1);
  const loading = items.isLoading || workouts.isLoading || weigh.isLoading;

  return (
    <>
      <Stack.Screen options={{ title: t('Weekly check-in') }} />
      <Screen>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <IconButton icon="chevron-left" label={t('Previous week')} onPress={() => setWeekStart(addDays(weekStart, -7))} />
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text weight="bold" size="lg">
              {formatShortDate(fromDay(weekStart))} – {formatShortDate(fromDay(weekEnd))}
            </Text>
            <Text size="xs" color="textSecondary">
              {isCurrent ? t('This week so far · {n} of 7 days', { n: c.daysElapsed }) : t('Monday to Sunday')}
            </Text>
          </View>
          <IconButton icon="chevron-right" label={t('Next week')} disabled={isCurrent} onPress={() => setWeekStart(addDays(weekStart, 7))} />
        </View>

        {loading ? (
          <SkeletonList rows={3} />
        ) : (
          <>
            <Card style={{ gap: spacing.sm }}>
              <Label>{t('Takeaways')}</Label>
              {c.insights.map((s, i) => (
                <View key={i} style={{ flexDirection: 'row', gap: spacing.sm }}>
                  <Icon name="arrow-right" size={icon.sm} tone="textSecondary" />
                  <Text style={{ flex: 1 }}>{s}</Text>
                </View>
              ))}
            </Card>

            <View style={{ flexDirection: 'row', gap: spacing.md }}>
              <MetricTile
                label={t('Weight trend')}
                value={c.weight.change === null ? '—' : `${c.weight.change > 0 ? '+' : ''}${w(c.weight.change)}`}
                unit={c.weight.change === null ? undefined : units.weight}
              />
              <MetricTile label={t('Avg kcal')} value={c.nutrition.avgCalories === null ? '—' : groupNumber(c.nutrition.avgCalories)} />
              <MetricTile label={t('Workouts')} value={String(c.training.workouts)} unit={`/ ${c.training.goal}`} />
            </View>

            <Section title={t('Weight')}>
              <Row label={t('Trend')} value={c.weight.end === null ? t('No weigh-ins yet') : `${c.weight.start === null ? '—' : w(c.weight.start)} → ${w(c.weight.end)} ${units.weight}`} />
              <Row label={t('Weigh-ins')} value={t('{n} of {total} days', { n: c.weight.weighIns, total: c.daysElapsed })} />
            </Section>

            <Section title={t('Nutrition')}>
              <Row label={t('Full days logged')} value={t('{n} of {total}', { n: c.nutrition.loggedDays, total: c.daysElapsed })} />
              <Row
                label={t('Average calories')}
                value={c.nutrition.avgCalories === null ? '—' : t('{kcal} kcal ({diff} vs goal)', { kcal: groupNumber(c.nutrition.avgCalories), diff: `${(c.nutrition.calorieDiff ?? 0) > 0 ? '+' : ''}${groupNumber(c.nutrition.calorieDiff ?? 0)}` })}
              />
              <Row label={t('Days on target')} value={t('{n} of {total}', { n: c.nutrition.daysOnTarget, total: c.nutrition.loggedDays })} />
              <Row label={t('Average protein')} value={c.nutrition.avgProtein === null ? '—' : t('{n} of {total}', { n: `${c.nutrition.avgProtein} g`, total: `${goals.protein_g} g` })} />
            </Section>

            <Section title={t('Training')}>
              <Row label={t('Workouts')} value={t('{n} of {total}', { n: c.training.workouts, total: c.training.goal })} />
              <Row label={t('Time')} value={t('{n} min', { n: c.training.minutes })} />
              <Row label={t('Volume')} value={`${groupNumber(weightToDisplay(c.training.volumeKg, units.weight))} ${units.weight}`} />
              <Row label={t('New records')} value={String(c.training.prs)} />
            </Section>

            <Section title={t('Habits')}>
              <Row label={t('Water (avg on logged days)')} value={c.habits.waterAvgMl === null ? '—' : formatWater(c.habits.waterAvgMl, units.water)} />
              <Row label={t('Water goal reached')} value={t('{n} of {total} days', { n: c.habits.waterGoalDays, total: c.daysElapsed })} />
              {(creatine.data ?? []).length ? <Row label={t('Creatine')} value={t('{n} of {total} days', { n: c.habits.creatineDays, total: c.daysElapsed })} /> : null}
            </Section>

            <MaintenanceCard />
          </>
        )}
      </Screen>
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card style={{ gap: spacing.sm }}>
      <Label>{title}</Label>
      {children}
    </Card>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: spacing.md }}>
      <Text color="textSecondary" style={{ flex: 1 }}>
        {label}
      </Text>
      <Text weight="medium" align="right" style={{ flexShrink: 1 }}>
        {value}
      </Text>
    </View>
  );
}
