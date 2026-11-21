import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Label, Ring, Sheet, Text } from '@/components';
import { useEntryItems, useWater } from '@/features/diet/api/queries';
import { sumMacros } from '@/features/diet/logic/totals';
import { today } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { formatWater, waterToDisplay } from '@/lib/units';
import { spacing, type ColorTokens } from '@/theme';
import { customizedFields } from '@/features/onboarding/logic/plan';
import { useRecommendedPlan } from '../useRecommendedPlan';
import { TargetsSection } from './SettingsSections';

function Mini({ label, value, max, color, target }: { label: string; value: number; max: number; color: keyof ColorTokens; target: string }) {
  return (
    <View style={{ alignItems: 'center', gap: spacing.xs, flex: 1 }}>
      <Ring value={value} max={max} size={54} stroke={6} color={color} overColor="warning">
        <Text size="xs" weight="bold" tabular style={{ fontSize: 11 }}>
          {max > 0 ? Math.min(999, Math.round((value / max) * 100)) : 0}%
        </Text>
      </Ring>
      <Text size="xs" weight="semibold" numberOfLines={1}>
        {label}
      </Text>
      <Text size="xs" color="textSecondary" tabular numberOfLines={1} adjustsFontSizeToFit>
        {target}
      </Text>
    </View>
  );
}

/** Daily targets as mini rings (today's progress) + Edit sheet. */
export function GoalsCard({ enterIndex }: { enterIndex?: number }) {
  const targets = useSettings((s) => s.targets);
  const waterGoal = useSettings((s) => s.waterGoalMl);
  const waterUnit = useSettings((s) => s.units.water);
  const t = today();
  const items = useEntryItems(t);
  const water = useWater(t);
  const total = sumMacros(items.data ?? []);
  const drank = (water.data ?? []).reduce((s, w) => s + Number(w.amount_ml), 0);
  const [edit, setEdit] = useState(false);
  const rec = useRecommendedPlan();
  const custom = rec ? customizedFields({ ...targets, waterMl: waterGoal }, rec) : [];
  return (
    <Card enterIndex={enterIndex} style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Label>Daily goals</Label>
          <Text size="xs" color="textMuted">
            {rec ? (custom.length ? `Custom targets · recommended ${rec.calories.toLocaleString('en-US')} kcal` : 'Your recommended targets') : 'Rings show today’s progress'}
          </Text>
        </View>
        <Button title="Edit" icon="create-outline" small variant="secondary" onPress={() => setEdit(true)} />
      </View>
      <View style={{ flexDirection: 'row', gap: spacing.xs }}>
        <Mini label="kcal" value={total.calories} max={targets.calories} color="calories" target={String(targets.calories)} />
        <Mini label="Protein" value={total.protein_g} max={targets.protein_g} color="protein" target={`${Math.round(targets.protein_g)} g`} />
        <Mini label="Carbs" value={total.carbs_g} max={targets.carbs_g} color="carbs" target={`${Math.round(targets.carbs_g)} g`} />
        <Mini label="Fat" value={total.fat_g} max={targets.fat_g} color="fat" target={`${Math.round(targets.fat_g)} g`} />
        <Mini label="Water" value={waterToDisplay(drank, waterUnit)} max={waterToDisplay(waterGoal, waterUnit)} color="water" target={formatWater(waterGoal, waterUnit)} />
      </View>
      <Sheet visible={edit} onClose={() => setEdit(false)} title="Daily goals">
        <TargetsSection bare />
        <Button title="Done" onPress={() => setEdit(false)} />
      </Sheet>
    </Card>
  );
}
