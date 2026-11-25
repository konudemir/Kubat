import { Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { BarChart, Card, IconButton, Label, MacroBar, Row, Screen, Text } from '@/components';
import { useDayFlags } from '@/features/diet/api/dayFlags';
import { AdherenceCard } from '@/features/diet/components/AdherenceCard';
import { weekAdherence } from '@/features/diet/logic/adherence';
import { useEntryItems, useWater, useWeighIns } from '@/features/diet/api/queries';
import { isOnTarget, totalsByDay, weeklySummary } from '@/features/diet/logic/totals';
import { dailyWeights, movingAverage } from '@/features/diet/logic/weight';
import { addDays, dayRange, dowShort, formatShortDate, fromDay, startOfWeek, today } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { useGoals } from '@/features/goals/useGoals';
import { formatWater, groupNumber, trimNumber, weightToDisplay } from '@/lib/units';
import { spacing } from '@/theme';
import { t } from '@/lib/i18n';

export default function WeeklySummary() {
  const settings = useSettings();
  const goals = useGoals();
  const pct = Math.round(goals.onTarget * 100);
  const [start, setStart] = useState(startOfWeek(today()));
  const end = addDays(start, 6);
  const days = dayRange(start, end);
  const items = useEntryItems(start, end);
  const water = useWater(start, end);
  const weigh = useWeighIns();

  const byDay = useMemo(() => totalsByDay(items.data ?? []), [items.data]);
  const { partial } = useDayFlags();
  const summary = weeklySummary(byDay, days, goals.calories, goals.onTarget, partial);
  const adherence = weekAdherence(byDay, days, goals, goals.onTarget, partial);
  const waterTotal = (water.data ?? []).reduce((s, w) => s + Number(w.amount_ml), 0);
  const waterDays = new Set((water.data ?? []).map((w) => w.date)).size || 1;

  const weightDelta = useMemo(() => {
    const ma = movingAverage(dailyWeights(weigh.data ?? []));
    const inWeek = ma.filter((p) => p.date >= start && p.date <= end);
    const before = [...ma].reverse().find((p) => p.date < start);
    const last = inWeek[inWeek.length - 1];
    const first = before ?? inWeek[0];
    if (!last || !first || first.date === last.date) return null;
    return last.weight_kg - first.weight_kg;
  }, [weigh.data, start, end]);

  return (
    <>
      <Stack.Screen options={{ title: t('Weekly summary') }} />
      <Screen onRefresh={() => (items.refetch(), water.refetch())} refreshing={items.isRefetching}>
        <Row style={{ justifyContent: 'space-between' }}>
          <IconButton icon="chevron-left" onPress={() => setStart(addDays(start, -7))} />
          <Text weight="bold" size="lg">
            {formatShortDate(fromDay(start))} – {formatShortDate(fromDay(end))}
          </Text>
          <IconButton icon="chevron-right" onPress={() => setStart(addDays(start, 7))} disabled={start >= startOfWeek(today())} />
        </Row>
        <Card style={{ gap: spacing.md }}>
          <Label>{t('Calories per day')}</Label>
          <BarChart
            color="calories"
            bars={days.map((d) => {
              const kcal = byDay.get(d)?.calories ?? 0;
              return { label: dowShort(fromDay(d).getDay()), value: kcal > 0 ? kcal : null, muted: partial.has(d), highlight: !partial.has(d) && isOnTarget(kcal, goals.calories, goals.onTarget) };
            })}
            target={goals.calories}
          />
          <Text size="xs" color="textMuted">
            {t('Highlighted bars are within ±{pct}% of your {kcal} kcal goal (line).', { pct, kcal: groupNumber(goals.calories) })}
          </Text>
        </Card>
        <Row gap={spacing.md}>
          <Stat label={t('Avg kcal')} value={String(summary.avg.calories)} />
          <Stat label={t('On target')} value={`${summary.daysOnTarget}/${summary.loggedDays || 0}`} />
          <Stat
            label={t('Weight')}
            value={weightDelta === null ? '—' : `${weightDelta > 0 ? '+' : ''}${trimNumber(weightToDisplay(weightDelta, settings.units.weight), 1)}`}
            unit={weightDelta === null ? '' : settings.units.weight}
          />
        </Row>
        <AdherenceCard a={adherence} days={days} />
        <Card style={{ gap: spacing.md }}>
          <Label>{t('Average macros ({n} logged days)', { n: summary.loggedDays })}</Label>
          <MacroBar label={t('Protein')} value={summary.avg.protein_g} target={goals.protein_g} color="protein" />
          <MacroBar label={t('Carbs')} value={summary.avg.carbs_g} target={goals.carbs_g} color="carbs" />
          <MacroBar label={t('Fat')} value={summary.avg.fat_g} target={goals.fat_g} color="fat" />
        </Card>
        <Card>
          <Label>{t('Water')}</Label>
          <Text>{t('Avg {amount} / day', { amount: formatWater(waterTotal / waterDays, settings.units.water) })}</Text>
        </Card>
      </Screen>
    </>
  );
}

function Stat({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <Card style={{ flex: 1 }}>
      <Label>{label}</Label>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: spacing.xs }}>
        <Text size="lg" weight="bold">
          {value}
        </Text>
        {unit ? <Text color="textSecondary">{unit}</Text> : null}
      </View>
    </Card>
  );
}
