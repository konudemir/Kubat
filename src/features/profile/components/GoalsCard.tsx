import { router } from 'expo-router';
import { View } from 'react-native';

import { Button, Card, Num, Text } from '@/components';
import { macroPercents } from '@/features/goals/logic';
import { useGoals } from '@/features/goals/useGoals';
import { useSettings } from '@/lib/settings';
import { groupNumber, trimNumber, waterToDisplay } from '@/lib/units';
import { control, radius, spacing, useTheme, type ColorTokens } from '@/theme';
import { customizedFields } from '@/features/onboarding/logic/plan';
import { useRecommendedPlan } from '../useRecommendedPlan';
import { t } from '@/lib/i18n';

function Goal({ label, value, unit, color }: { label: string; value: string; unit: string; color: keyof ColorTokens }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: control.md }}>
      <View style={{ width: spacing.sm, height: spacing.sm, borderRadius: radius.pill, backgroundColor: c[color] }} />
      <Text style={{ flex: 1 }}>{label}</Text>
      <Num value={value} unit={unit} size="md" />
    </View>
  );
}

/** Daily targets as a plain list (data colors as dots) + Edit sheet. */
export function GoalsCard({ enterIndex }: { enterIndex?: number }) {
  const goals = useGoals();
  const waterUnit = useSettings((s) => s.units.water);
  const rec = useRecommendedPlan();
  const pct = macroPercents(goals);
  const custom = rec ? customizedFields(goals, rec) : [];
  return (
    <Card enterIndex={enterIndex} onPress={() => router.push('/goals')} style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <View style={{ flex: 1 }}>
          <Text weight="semibold">{t('Goals')}</Text>
          <Text size="xs" color="textSecondary">
            {rec ? (custom.length ? `Custom · recommended ${groupNumber(rec.calories)} kcal` : t('Recommended for you')) : t('Set your own targets')}
          </Text>
        </View>
        <Button title={t('Edit')} small variant="secondary" onPress={() => router.push('/goals')} />
      </View>
      <View>
        <Goal label={t('Calories')} value={groupNumber(goals.calories)} unit="kcal" color="calories" />
        <Goal label={t('Protein')} value={String(Math.round(goals.protein_g))} unit={`g · ${pct.protein}%`} color="protein" />
        <Goal label={t('Carbs')} value={String(Math.round(goals.carbs_g))} unit={`g · ${pct.carbs}%`} color="carbs" />
        <Goal label={t('Fat')} value={String(Math.round(goals.fat_g))} unit={`g · ${pct.fat}%`} color="fat" />
        <Goal label={t('Water')} value={trimNumber(waterToDisplay(goals.waterMl, waterUnit), 0)} unit={waterUnit === 'ml' ? 'ml' : 'fl oz'} color="water" />
        <Goal label={goals.splitCore ? t('Gym workouts') : t('Workouts')} value={String(goals.workoutsPerWeek)} unit={t('per week')} color="workouts" />
        {goals.splitCore ? <Goal label={t('Core workouts')} value={String(goals.coreWorkoutsPerWeek)} unit={t('per week')} color="workouts" /> : null}
      </View>
    </Card>
  );
}
