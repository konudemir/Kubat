import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Num, Sheet, Text } from '@/components';
import { useSettings } from '@/lib/settings';
import { groupNumber, trimNumber, waterToDisplay } from '@/lib/units';
import { control, radius, spacing, useTheme, type ColorTokens } from '@/theme';
import { customizedFields } from '@/features/onboarding/logic/plan';
import { useRecommendedPlan } from '../useRecommendedPlan';
import { TargetsSection } from './SettingsSections';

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
  const targets = useSettings((s) => s.targets);
  const waterGoal = useSettings((s) => s.waterGoalMl);
  const waterUnit = useSettings((s) => s.units.water);
  const [edit, setEdit] = useState(false);
  const rec = useRecommendedPlan();
  const custom = rec ? customizedFields({ ...targets, waterMl: waterGoal }, rec) : [];
  return (
    <Card enterIndex={enterIndex} style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <View style={{ flex: 1 }}>
          <Text weight="semibold">Daily goals</Text>
          <Text size="xs" color="textSecondary">
            {rec ? (custom.length ? `Custom · recommended ${groupNumber(rec.calories)} kcal` : 'Recommended for you') : 'Set your own targets'}
          </Text>
        </View>
        <Button title="Edit" small variant="secondary" onPress={() => setEdit(true)} />
      </View>
      <View>
        <Goal label="Calories" value={groupNumber(targets.calories)} unit="kcal" color="calories" />
        <Goal label="Protein" value={String(Math.round(targets.protein_g))} unit="g" color="protein" />
        <Goal label="Carbs" value={String(Math.round(targets.carbs_g))} unit="g" color="carbs" />
        <Goal label="Fat" value={String(Math.round(targets.fat_g))} unit="g" color="fat" />
        <Goal label="Water" value={trimNumber(waterToDisplay(waterGoal, waterUnit), 0)} unit={waterUnit === 'ml' ? 'ml' : 'fl oz'} color="water" />
      </View>
      <Sheet visible={edit} onClose={() => setEdit(false)} title="Daily goals">
        <TargetsSection bare />
        <Button title="Done" onPress={() => setEdit(false)} />
      </Sheet>
    </Card>
  );
}
