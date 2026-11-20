import { router } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';

import { BarChart, Card, EmptyState, SkeletonList, Label, MetricTile, Text } from '@/components';
import { useEntryItems } from '@/features/diet/api/queries';
import { isOnTarget, totalsByDay } from '@/features/diet/logic/totals';
import { fromDay, formatShortDate } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { radius, spacing, useTheme } from '@/theme';
import { dailyCalories, nutritionSummary } from '../logic/aggregate';

/** Progress → Nutrition: avg calories vs target, macro split, days on target. */
export function NutritionSection({ start, end }: { start: string; end: string }) {
  const { c } = useTheme();
  const targets = useSettings((s) => s.targets);
  const items = useEntryItems(start, end);
  const byDay = useMemo(() => totalsByDay(items.data ?? []), [items.data]);
  const s = nutritionSummary(byDay, start, end, targets.calories);
  const days = useMemo(() => dailyCalories(byDay, start, end, 31), [byDay, start, end]);
  const diff = s.avgCalories - targets.calories;

  if (items.isLoading && s.loggedDays === 0) return <SkeletonList rows={3} height={120} />;
  if (s.loggedDays === 0) {
    return (
      <Card>
        <EmptyState icon="restaurant-outline" title="Nothing logged in this range" message="Log meals to see your averages and macro split." action="Go to Diet" onAction={() => router.navigate('/diet')} />
      </Card>
    );
  }
  const split = [
    { key: 'Protein', pct: s.split.protein, color: c.protein, g: s.avgProtein },
    { key: 'Carbs', pct: s.split.carbs, color: c.carbs, g: s.avgCarbs },
    { key: 'Fat', pct: s.split.fat, color: c.fat, g: s.avgFat },
  ];
  return (
    <View style={{ gap: spacing.lg }}>
      <View style={{ flexDirection: 'row', gap: spacing.md }}>
        <MetricTile
          label="Avg kcal"
          value={String(s.avgCalories)}
          sub={`${diff > 0 ? '+' : ''}${diff} vs ${targets.calories}`}
          subColor={isOnTarget(s.avgCalories, targets.calories) ? 'success' : 'warning'}
        />
        <MetricTile label="On target" value={`${s.daysOnTarget}/${s.loggedDays}`} sub="days ±10%" />
        <MetricTile label="Logged" value={String(s.loggedDays)} sub="days" />
      </View>
      <Card style={{ gap: spacing.md }}>
        <Label>Calories{days.length >= 31 ? ' · last 31 days' : ''}</Label>
        <BarChart
          height={150}
          target={targets.calories}
          bars={days.map((d) => ({ label: days.length > 10 ? formatShortDate(fromDay(d.day)) : String(fromDay(d.day).getDate()), value: d.kcal, highlight: isOnTarget(d.kcal, targets.calories) }))}
        />
        <Text size="xs" color="textMuted">
          Filled bars are within ±10% of your {targets.calories} kcal target (dashed line). Tap a bar for its value.
        </Text>
      </Card>
      <Card style={{ gap: spacing.md }}>
        <Label>Macro split (avg per logged day)</Label>
        <View style={{ flexDirection: 'row', height: 14, borderRadius: radius.pill, overflow: 'hidden', backgroundColor: c.surfaceRaised }}>
          {split.map((m) => (
            <View key={m.key} style={{ flex: Math.max(0.001, m.pct), backgroundColor: m.color }} />
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: spacing.md }}>
          {split.map((m) => (
            <View key={m.key} style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: m.color }} />
                <Text size="xs" color="textSecondary">
                  {m.key}
                </Text>
              </View>
              <Text size="lg" weight="heavy" tabular>
                {Math.round(m.pct * 100)}%
              </Text>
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
