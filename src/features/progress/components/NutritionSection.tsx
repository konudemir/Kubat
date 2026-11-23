import { router } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';

import { BarChart, Card, EmptyState, Label, MetricTile, Num, SkeletonList, Text } from '@/components';
import { useDayFlags } from '@/features/diet/api/dayFlags';
import { useEntryItems } from '@/features/diet/api/queries';
import { MaintenanceCard } from '@/features/tdee/MaintenanceCard';
import { isOnTarget, totalsByDay } from '@/features/diet/logic/totals';
import { fromDay, formatShortDate } from '@/lib/dates';
import { groupNumber } from '@/lib/units';
import { useGoals } from '@/features/goals/useGoals';
import { radius, spacing, useTheme } from '@/theme';
import { dailyCalories, nutritionSummary } from '../logic/aggregate';
import { t } from '@/lib/i18n';

/** Progress → Nutrition: avg calories vs target, macro split, days on target. */
export function NutritionSection({ start, end }: { start: string; end: string }) {
  const { c } = useTheme();
  const targets = useGoals();
  const pct = Math.round(targets.onTarget * 100);
  const items = useEntryItems(start, end);
  const byDay = useMemo(() => totalsByDay(items.data ?? []), [items.data]);
  const { partial } = useDayFlags();
  const s = nutritionSummary(byDay, start, end, targets.calories, targets.onTarget, partial);
  const days = useMemo(() => dailyCalories(byDay, start, end, 31, partial), [byDay, start, end, partial]);
  const diff = s.avgCalories - targets.calories;

  if (items.isLoading && s.loggedDays === 0) return <SkeletonList rows={3} height={120} />;
  if (s.loggedDays === 0) {
    return (
      <Card>
        <EmptyState icon="utensils" title={t('Nothing logged in this range')} message={t('Log meals to see your averages and macro split.')} action={t('Go to Diet')} onAction={() => router.navigate('/diet')} />
      </Card>
    );
  }
  const split = [
    { key: t('Protein'), pct: s.split.protein, color: c.protein, g: s.avgProtein },
    { key: t('Carbs'), pct: s.split.carbs, color: c.carbs, g: s.avgCarbs },
    { key: t('Fat'), pct: s.split.fat, color: c.fat, g: s.avgFat },
  ];
  return (
    <View style={{ gap: spacing.lg }}>
      <MaintenanceCard compact />
      <Card style={{ gap: spacing.md }}>
        <View>
          <Label>{t('Average per logged day')}</Label>
          <Num value={groupNumber(s.avgCalories)} unit="kcal" size="xl" />
          <Text size="xs" color={isOnTarget(s.avgCalories, targets.calories, targets.onTarget) ? 'success' : 'warning'}>
            {t('{diff} kcal vs goal', { diff: `${diff > 0 ? '+' : ''}${groupNumber(diff)}` })}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', gap: spacing.lg }}>
          <MetricTile label={t('On target (±{pct}%)', { pct })} value={`${s.daysOnTarget}`} unit={t('/ {n} days', { n: s.loggedDays })} />
          <MetricTile label={t('Days logged')} value={String(s.loggedDays)} />
        </View>
      </Card>
      <Card style={{ gap: spacing.md }}>
        <Text weight="semibold">{t('Calories')}{days.length >= 31 ? ` · ${t('last 31 days')}` : ''}</Text>
        <BarChart
          color="calories"
          height={150}
          target={targets.calories}
          bars={days.map((d) => ({
            label: days.length > 10 ? formatShortDate(fromDay(d.day)) : String(fromDay(d.day).getDate()),
            value: d.kcal,
            muted: d.partial,
            highlight: d.kcal !== null && isOnTarget(d.kcal, targets.calories, targets.onTarget),
          }))}
        />
        <Text size="xs" color="textMuted">
          {t('Highlighted bars are within ±{pct}% of your {kcal} kcal goal (line). A dash means nothing was logged; outlined bars are days you marked as not a full day. Tap a bar for its value.', { pct, kcal: groupNumber(targets.calories) })}
        </Text>
      </Card>
      <Card style={{ gap: spacing.md }}>
        <Text weight="semibold">{t('Macro split')}</Text>
        <View style={{ flexDirection: 'row', height: spacing.sm, gap: spacing.xs / 2, borderRadius: radius.pill, overflow: 'hidden', backgroundColor: c.surfaceRaised }}>
          {split.map((m) => (
            <View key={m.key} style={{ flex: Math.max(0.001, m.pct), backgroundColor: m.color }} />
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: spacing.md }}>
          {split.map((m) => (
            <View key={m.key} style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
                <View style={{ width: spacing.sm, height: spacing.sm, borderRadius: radius.pill, backgroundColor: m.color }} />
                <Text size="xs" color="textSecondary">
                  {m.key}
                </Text>
              </View>
              <Num value={String(Math.round(m.pct * 100))} unit="%" size="lg" />
              <Text size="xs" color="textMuted" tabular>
                {m.g} g
              </Text>
            </View>
          ))}
        </View>
      </Card>
    </View>
  );
}
