import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Input, Label, Row, Segmented, Text } from '@/components';
import { formatDuration } from '@/lib/dates';
import { useSettings, type ThemePref } from '@/lib/settings';
import { parseDecimal, trimNumber, waterFromDisplay, waterToDisplay, type DistanceUnit, type WaterUnit, type WeightUnit } from '@/lib/units';
import { spacing } from '@/theme';

export function UnitsSection() {
  const units = useSettings((s) => s.units);
  const set = useSettings((s) => s.set);
  return (
    <Card style={{ gap: spacing.md }}>
      <Label>Units</Label>
      <Text size="sm" color="textSecondary">
        Weight
      </Text>
      <Segmented<WeightUnit> value={units.weight} onChange={(weight) => set({ units: { ...units, weight } })} options={[{ value: 'kg', label: 'kg' }, { value: 'lb', label: 'lb' }]} />
      <Text size="sm" color="textSecondary">
        Distance
      </Text>
      <Segmented<DistanceUnit> value={units.distance} onChange={(distance) => set({ units: { ...units, distance } })} options={[{ value: 'km', label: 'km' }, { value: 'mi', label: 'mi' }]} />
      <Text size="sm" color="textSecondary">
        Water
      </Text>
      <Segmented<WaterUnit> value={units.water} onChange={(water) => set({ units: { ...units, water } })} options={[{ value: 'ml', label: 'ml' }, { value: 'floz', label: 'fl oz' }]} />
    </Card>
  );
}

/** Numeric field that commits on blur / submit. */
function NumField({ label, value, onCommit, suffix }: { label: string; value: number; onCommit: (n: number) => void; suffix?: string }) {
  const [text, setText] = useState(trimNumber(value, 1));
  useEffect(() => setText(trimNumber(value, 1)), [value]);
  const commit = () => {
    const n = parseDecimal(text);
    if (n !== null && n >= 0) onCommit(n);
    else setText(trimNumber(value, 1));
  };
  return (
    <View style={{ flex: 1 }}>
      <Input label={label} value={text} onChangeText={setText} onBlur={commit} onSubmitEditing={commit} keyboardType="decimal-pad" suffix={suffix} />
    </View>
  );
}

export function TargetsSection() {
  const targets = useSettings((s) => s.targets);
  const waterGoal = useSettings((s) => s.waterGoalMl);
  const waterUnit = useSettings((s) => s.units.water);
  const set = useSettings((s) => s.set);
  const macroKcal = Math.round(targets.protein_g * 4 + targets.carbs_g * 4 + targets.fat_g * 9);
  return (
    <Card style={{ gap: spacing.md }}>
      <Label>Daily targets</Label>
      <NumField label="Calories" value={targets.calories} suffix="kcal" onCommit={(calories) => set({ targets: { ...targets, calories: Math.round(calories) } })} />
      <Row>
        <NumField label="Protein" value={targets.protein_g} suffix="g" onCommit={(protein_g) => set({ targets: { ...targets, protein_g } })} />
        <NumField label="Carbs" value={targets.carbs_g} suffix="g" onCommit={(carbs_g) => set({ targets: { ...targets, carbs_g } })} />
        <NumField label="Fat" value={targets.fat_g} suffix="g" onCommit={(fat_g) => set({ targets: { ...targets, fat_g } })} />
      </Row>
      <Text size="xs" color={Math.abs(macroKcal - targets.calories) > targets.calories * 0.1 ? 'warning' : 'textMuted'}>
        Macros add up to {macroKcal} kcal (4/4/9).
      </Text>
      <NumField
        label="Water goal"
        value={Math.round(waterToDisplay(waterGoal, waterUnit))}
        suffix={waterUnit === 'ml' ? 'ml' : 'fl oz'}
        onCommit={(n) => set({ waterGoalMl: Math.round(waterFromDisplay(n, waterUnit)) })}
      />
    </Card>
  );
}

const RESTS = [60, 90, 120, 150, 180, 240];

export function WorkoutSection() {
  const rest = useSettings((s) => s.defaultRestSeconds);
  const set = useSettings((s) => s.set);
  return (
    <Card style={{ gap: spacing.md }}>
      <Label>Default rest timer</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {RESTS.map((s) => (
          <Button key={s} title={formatDuration(s)} small variant={s === rest ? 'primary' : 'secondary'} onPress={() => set({ defaultRestSeconds: s })} />
        ))}
      </View>
      <Text size="xs" color="textMuted">
        Per-exercise rest can be changed with the ⏱ button on each exercise during a workout.
      </Text>
    </Card>
  );
}

export function ThemeSection() {
  const theme = useSettings((s) => s.theme);
  const set = useSettings((s) => s.set);
  return (
    <Card style={{ gap: spacing.md }}>
      <Label>Theme</Label>
      <Segmented<ThemePref>
        value={theme}
        onChange={(t) => set({ theme: t })}
        options={[
          { value: 'system', label: 'System' },
          { value: 'light', label: 'Light' },
          { value: 'dark', label: 'Dark' },
        ]}
      />
    </Card>
  );
}
