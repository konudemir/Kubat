import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Input, Label, Row, Text } from '@/components';
import { formatDuration } from '@/lib/dates';
import { customizedFields, type Plan } from '@/features/onboarding/logic/plan';
import { useSettings } from '@/lib/settings';
import { useRecommendedPlan } from '../useRecommendedPlan';
import { parseDecimal, trimNumber, waterFromDisplay, waterToDisplay } from '@/lib/units';
import { spacing } from '@/theme';

/** Numeric field that commits on blur / submit; shows the recommended value under it. */
function NumField({
  label,
  value,
  onCommit,
  suffix,
  recommended,
}: {
  label: string;
  value: number;
  onCommit: (n: number) => void;
  suffix?: string;
  /** Recommended value in the same display unit (omit when there's no recommendation). */
  recommended?: number;
}) {
  const [text, setText] = useState(trimNumber(value, 1));
  useEffect(() => setText(trimNumber(value, 1)), [value]);
  const commit = () => {
    const n = parseDecimal(text);
    if (n !== null && n >= 0) onCommit(n);
    else setText(trimNumber(value, 1));
  };
  const differs = recommended !== undefined && Math.abs(recommended - value) > (suffix === 'ml' ? 50 : 1);
  return (
    <View style={{ flex: 1, gap: 4 }}>
      <Input label={label} value={text} onChangeText={setText} onBlur={commit} onSubmitEditing={commit} keyboardType="decimal-pad" suffix={suffix} />
      {recommended !== undefined ? (
        <Text size="xs" color={differs ? 'textSecondary' : 'success'} numberOfLines={2}>
          {differs ? 'Recommended ' : '✓ Recommended'}
          {differs ? (
            <>
              <Text size="xs" weight="bold" color="textSecondary">
                {Math.round(recommended).toLocaleString('en-US')}
              </Text>
              <Text size="xs" weight="bold" color="accent" onPress={() => onCommit(recommended)}>
                {'  Use'}
              </Text>
            </>
          ) : null}
        </Text>
      ) : null}
    </View>
  );
}

/**
 * Daily calorie / macro / water targets. They start as the recommendation from
 * setup; any field can be changed, and the recommended value stays visible.
 * `recommended` overrides the saved-answers recommendation (onboarding passes its live plan).
 */
export function TargetsSection({ bare, recommended }: { bare?: boolean; recommended?: Plan | null } = {}) {
  const targets = useSettings((s) => s.targets);
  const waterGoal = useSettings((s) => s.waterGoalMl);
  const waterUnit = useSettings((s) => s.units.water);
  const set = useSettings((s) => s.set);
  const saved = useRecommendedPlan();
  const rec = recommended === undefined ? saved : recommended;
  const macroKcal = Math.round(targets.protein_g * 4 + targets.carbs_g * 4 + targets.fat_g * 9);
  const custom = rec ? customizedFields({ ...targets, waterMl: waterGoal }, rec) : [];
  const Wrap = bare ? View : Card;
  return (
    <Wrap style={{ gap: spacing.md }}>
      {bare ? null : <Label>Daily targets</Label>}
      <NumField label="Calories" value={targets.calories} suffix="kcal" recommended={rec?.calories} onCommit={(calories) => set({ targets: { ...targets, calories: Math.round(calories) } })} />
      <Row style={{ alignItems: 'flex-start' }}>
        <NumField label="Protein" value={targets.protein_g} suffix="g" recommended={rec?.protein_g} onCommit={(protein_g) => set({ targets: { ...targets, protein_g: Math.round(protein_g) } })} />
        <NumField label="Carbs" value={targets.carbs_g} suffix="g" recommended={rec?.carbs_g} onCommit={(carbs_g) => set({ targets: { ...targets, carbs_g: Math.round(carbs_g) } })} />
        <NumField label="Fat" value={targets.fat_g} suffix="g" recommended={rec?.fat_g} onCommit={(fat_g) => set({ targets: { ...targets, fat_g: Math.round(fat_g) } })} />
      </Row>
      <Text size="xs" color={Math.abs(macroKcal - targets.calories) > targets.calories * 0.1 ? 'warning' : 'textMuted'}>
        Macros add up to {macroKcal} kcal (4/4/9).
      </Text>
      <NumField
        label="Water goal"
        value={Math.round(waterToDisplay(waterGoal, waterUnit))}
        suffix={waterUnit === 'ml' ? 'ml' : 'fl oz'}
        recommended={rec ? Math.round(waterToDisplay(rec.waterMl, waterUnit)) : undefined}
        onCommit={(n) => set({ waterGoalMl: Math.round(waterFromDisplay(n, waterUnit)) })}
      />
      {rec && custom.length ? (
        <Button
          title="Reset all to recommended"
          icon="refresh"
          variant="secondary"
          small
          onPress={() => set({ targets: { calories: rec.calories, protein_g: rec.protein_g, carbs_g: rec.carbs_g, fat_g: rec.fat_g }, waterGoalMl: rec.waterMl })}
        />
      ) : null}
      {!rec ? (
        <Text size="xs" color="textMuted">
          Finish setup (Profile → Redo setup) to get recommended targets.
        </Text>
      ) : null}
    </Wrap>
  );
}

const RESTS = [60, 90, 120, 150, 180, 240];

export function WorkoutSection({ bare }: { bare?: boolean } = {}) {
  const rest = useSettings((s) => s.defaultRestSeconds);
  const set = useSettings((s) => s.set);
  const Wrap = bare ? View : Card;
  return (
    <Wrap style={{ gap: spacing.md }}>
      {bare ? null : <Label>Default rest timer</Label>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {RESTS.map((s) => (
          <Button key={s} title={formatDuration(s)} small variant={s === rest ? 'primary' : 'secondary'} onPress={() => set({ defaultRestSeconds: s })} />
        ))}
      </View>
      <Text size="xs" color="textMuted">
        Per-exercise rest can be changed with the ⏱ button on each exercise during a workout.
      </Text>
    </Wrap>
  );
}
