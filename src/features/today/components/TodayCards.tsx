import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Icon, IconButton, Label, Num, Odometer, PressableScale, Sparkline, Text, TrendArrow } from '@/components';
import { useSettings } from '@/lib/settings';
import { addWater, deleteWater } from '@/features/diet/api/mutations';
import { CustomWaterSheet } from '@/features/diet/components/CustomWaterSheet';
import { WaterGlass } from '@/features/diet/components/WaterGlass';
import { waterPresets } from '@/features/diet/logic/water';
import { ElapsedTimer } from '@/features/workouts/components/Timers';
import { startWorkout } from '@/features/workouts/start';
import type { ActiveWorkout } from '@/features/workouts/types';
import type { TemplateExerciseRow, TemplateRow, WaterLogRow } from '@/lib/db-types';
import { formatShortDate } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { formatWater, trimNumber, waterToDisplay, weightToDisplay, type WaterUnit, type WeightUnit } from '@/lib/units';
import { control, icon, radius, spacing, useTheme } from '@/theme';

/** Card title row: label on the left, optional detail on the right. */
function CardTitle({ title, right }: { title: string; right?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: spacing.xl }}>
      <Text weight="semibold" style={{ flex: 1 }} numberOfLines={1}>
        {title}
      </Text>
      {right}
    </View>
  );
}

/** Resume an in-progress workout, or start the suggested template / an empty one. */
export function WorkoutTodayCard({
  active,
  suggestion,
  rows,
  weekCount,
  enterIndex,
}: {
  active: ActiveWorkout | null;
  suggestion: TemplateRow | null;
  rows: TemplateExerciseRow[];
  weekCount: number;
  enterIndex?: number;
}) {
  const weekText = `${weekCount} this week`;
  if (active) {
    return (
      <Card tone="accent" enterIndex={enterIndex} onPress={() => router.push('/workout/active')} style={{ gap: spacing.md }}>
        <CardTitle title="Workout in progress" right={active.durationOverride ? <Label>Past workout</Label> : <ElapsedTimer since={active.startedAt} />} />
        <Text size="lg" weight="semibold" numberOfLines={1}>
          {active.name}
        </Text>
        <Button title="Resume" icon="play" onPress={() => router.push('/workout/active')} />
      </Card>
    );
  }
  const mine = suggestion ? rows.filter((r) => r.template_id === suggestion.id) : [];
  return (
    <Card enterIndex={enterIndex} style={{ gap: spacing.md }}>
      <CardTitle title={suggestion ? 'Up next' : 'Workout'} right={<Label>{weekText}</Label>} />
      {suggestion ? (
        <View>
          <Text size="lg" weight="semibold" numberOfLines={1}>
            {suggestion.name}
          </Text>
          <Text size="sm" color="textSecondary" numberOfLines={2}>
            {mine.length ? mine.map((r) => r.exercise_name).join(' · ') : 'No exercises yet'}
          </Text>
          {suggestion.last_used_at ? (
            <Text size="xs" color="textMuted">
              Last done {formatShortDate(suggestion.last_used_at)}
            </Text>
          ) : null}
        </View>
      ) : (
        <Text size="sm" color="textSecondary">
          Start an empty session and add exercises as you go.
        </Text>
      )}
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <Button title={suggestion ? `Start ${suggestion.name}` : 'Start workout'} icon="play" onPress={() => void startWorkout(suggestion ?? undefined, rows)} style={{ flex: 1 }} />
        {suggestion ? <Button title="Empty" variant="secondary" onPress={() => void startWorkout()} /> : null}
      </View>
    </Card>
  );
}

/** One quick-log button: glass icon + amount. */
function WaterButton({ iconSize, label, onPress, a11y, custom }: { iconSize: number; label: string; onPress: () => void; a11y: string; custom?: boolean }) {
  const { c } = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      style={{ flex: 1, minHeight: control.lg, borderRadius: radius.md, backgroundColor: c.surfaceRaised, alignItems: 'center', justifyContent: 'center', gap: spacing.xs, paddingVertical: spacing.sm }}>
      <Icon name={custom ? 'pencil' : 'glass'} size={iconSize} color={c.water} />
      <Text size="xs" weight="semibold" numberOfLines={1}>
        {label}
      </Text>
    </PressableScale>
  );
}

/** Water progress (animated glass) + small glass / large glass / custom amount buttons. */
export function WaterTodayCard({ day, logs, goalMl, unit, enterIndex }: { day: string; logs: WaterLogRow[]; goalMl: number; unit: WaterUnit; enterIndex?: number }) {
  const [custom, setCustom] = useState(false);
  const total = logs.reduce((s, l) => s + Number(l.amount_ml), 0);
  const presets = waterPresets(unit);
  const last = logs[logs.length - 1];
  const unitLabel = unit === 'ml' ? 'ml' : 'fl oz';
  const add = (ml: number) => {
    haptic.tap();
    addWater(day, ml);
  };
  return (
    <Card enterIndex={enterIndex} style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.lg }}>
        <WaterGlass fraction={goalMl > 0 ? total / goalMl : 0} />
        <View style={{ flex: 1 }}>
          <CardTitle title="Water" right={last ? <IconButton icon="undo" color="textSecondary" onPress={() => deleteWater(last.id)} label="Undo last water" /> : undefined} />
          <Num value={trimNumber(waterToDisplay(total, unit), 0)} unit={`/ ${trimNumber(waterToDisplay(goalMl, unit), 0)} ${unitLabel}`} size="xl" />
          <Text size="xs" color={total >= goalMl ? 'success' : 'textSecondary'}>
            {total >= goalMl ? 'Goal reached' : `${formatWater(Math.max(0, goalMl - total), unit)} to go`}
          </Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <WaterButton iconSize={icon.sm} label={formatWater(presets.small, unit)} a11y={`Add small glass ${formatWater(presets.small, unit)}`} onPress={() => add(presets.small)} />
        <WaterButton iconSize={icon.lg} label={formatWater(presets.large, unit)} a11y={`Add large glass ${formatWater(presets.large, unit)}`} onPress={() => add(presets.large)} />
        <WaterButton iconSize={icon.md} custom label="Custom" a11y="Add a custom amount of water" onPress={() => setCustom(true)} />
      </View>
      <CustomWaterSheet visible={custom} onClose={() => setCustom(false)} unit={unit} onAdd={add} />
    </Card>
  );
}

/** Latest weight, change vs last week, 30-day sparkline. */
export function WeightTodayCard({
  latest,
  change7,
  spark,
  unit,
  enterIndex,
}: {
  latest: { date: string; weight_kg: number } | null;
  change7: number | null;
  spark: number[];
  unit: WeightUnit;
  enterIndex?: number;
}) {
  const goal = useSettings((s) => s.body.goal);
  const ch = change7 === null ? null : weightToDisplay(change7, unit);
  return (
    <Card enterIndex={enterIndex} onPress={() => router.push('/diet/weight')} style={{ gap: spacing.sm }}>
      <CardTitle title="Weight" right={<Icon name="chevron-right" size={icon.sm} tone="textMuted" />} />
      {latest ? (
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md }}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing.xs }}>
              <Odometer value={weightToDisplay(latest.weight_kg, unit).toFixed(1)} size="xl" />
              <Text size="md" weight="medium" color="textSecondary" style={{ paddingBottom: spacing.xs }}>
                {unit}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
              {ch !== null ? <TrendArrow delta={ch} good={goal === 'gain' ? 'up' : goal === 'lose' ? 'down' : 'none'} /> : null}
              <Text size="xs" color={ch === null ? 'textMuted' : 'textSecondary'}>
                {ch === null ? `Logged ${formatShortDate(latest.date + 'T12:00:00')}` : `${ch > 0 ? '+' : ''}${trimNumber(ch, 1)} ${unit} vs last week`}
              </Text>
            </View>
          </View>
          <Sparkline values={spark.map((v) => weightToDisplay(v, unit))} width={spacing.xxl * 3} height={spacing.xxl + spacing.md} color="textSecondary" />
        </View>
      ) : (
        <Text size="sm" color="textSecondary">
          No weigh-ins yet. Tap to log your weight.
        </Text>
      )}
    </Card>
  );
}
