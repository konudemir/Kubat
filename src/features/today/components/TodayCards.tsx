import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { View } from 'react-native';

import { Button, Card, IconButton, Label, Odometer, Sparkline, Text, TrendArrow } from '@/components';
import { useSettings } from '@/lib/settings';
import { addWater, deleteWater } from '@/features/diet/api/mutations';
import { WaterGlass } from '@/features/diet/components/WaterGlass';
import { ElapsedTimer } from '@/features/workouts/components/Timers';
import { startWorkout } from '@/features/workouts/start';
import type { ActiveWorkout } from '@/features/workouts/types';
import type { TemplateExerciseRow, TemplateRow, WaterLogRow } from '@/lib/db-types';
import { formatShortDate } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { formatWater, trimNumber, waterFromDisplay, weightToDisplay, type WaterUnit, type WeightUnit } from '@/lib/units';
import { radius, spacing, useTheme, type ColorTokens } from '@/theme';

type IconName = keyof typeof Ionicons.glyphMap;

function CardTitle({ icon, tint, title, right }: { icon: IconName; tint: keyof ColorTokens; title: string; right?: React.ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
      <View style={{ width: 30, height: 30, borderRadius: radius.md, backgroundColor: c.surfaceRaised, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={17} color={c[tint]} />
      </View>
      <Text weight="bold" style={{ flex: 1 }} numberOfLines={1}>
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
  const weekText = `${weekCount} workout${weekCount === 1 ? '' : 's'} this week`;
  if (active) {
    return (
      <Card tone="accent" enterIndex={enterIndex} onPress={() => router.push('/workout/active')} style={{ gap: spacing.md }}>
        <CardTitle icon="barbell" tint="accent" title="Workout in progress" right={active.durationOverride ? <Text size="xs" weight="bold" color="accent">Past workout</Text> : <ElapsedTimer since={active.startedAt} />} />
        <Text size="xl" weight="heavy" numberOfLines={1}>
          {active.name}
        </Text>
        <Button title="Resume" icon="play" onPress={() => router.push('/workout/active')} />
      </Card>
    );
  }
  const mine = suggestion ? rows.filter((r) => r.template_id === suggestion.id) : [];
  return (
    <Card enterIndex={enterIndex} style={{ gap: spacing.md }}>
      <CardTitle
        icon="barbell-outline"
        tint="accent"
        title={suggestion ? 'Up next' : 'Workout'}
        right={
          <Text size="xs" color="textSecondary" weight="medium">
            {weekText}
          </Text>
        }
      />
      {suggestion ? (
        <View style={{ gap: 2 }}>
          <Text size="xl" weight="heavy" numberOfLines={1}>
            {suggestion.name}
          </Text>
          <Text size="sm" color="textSecondary" numberOfLines={1}>
            {mine.length ? mine.map((r) => r.exercise_name).join(' · ') : 'No exercises yet'}
            {suggestion.last_used_at ? `  ·  last ${formatShortDate(suggestion.last_used_at)}` : ''}
          </Text>
        </View>
      ) : (
        <Text size="sm" color="textSecondary">
          Start an empty session and add exercises as you go.
        </Text>
      )}
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <Button title={suggestion ? 'Start' : 'Start workout'} icon="play" onPress={() => void startWorkout(suggestion ?? undefined, rows)} style={{ flex: 1 }} />
        {suggestion ? <Button title="Empty" variant="secondary" onPress={() => void startWorkout()} /> : null}
      </View>
    </Card>
  );
}

/** Water progress + quick +250/+500 buttons. */
export function WaterTodayCard({ day, logs, goalMl, unit, enterIndex }: { day: string; logs: WaterLogRow[]; goalMl: number; unit: WaterUnit; enterIndex?: number }) {
  const total = logs.reduce((s, l) => s + Number(l.amount_ml), 0);
  const quick = unit === 'ml' ? [250, 500] : [waterFromDisplay(8, 'floz'), waterFromDisplay(16, 'floz')];
  const last = logs[logs.length - 1];
  const add = (ml: number) => {
    haptic.tap();
    addWater(day, ml);
  };
  return (
    <Card enterIndex={enterIndex}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.lg }}>
        <WaterGlass fraction={goalMl > 0 ? total / goalMl : 0} />
        <View style={{ flex: 1, gap: spacing.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
            <Text weight="bold">Water</Text>
            <Text size="xs" color="textSecondary">
              {goalMl > 0 ? `${Math.min(999, Math.round((total / goalMl) * 100))}%` : ''}
            </Text>
          </View>
          <Text size="xl" weight="heavy" tabular numberOfLines={1}>
            {formatWater(total, unit)}
            <Text size="sm" color="textSecondary">{` / ${formatWater(goalMl, unit)}`}</Text>
          </Text>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            {quick.map((ml) => (
              <Button key={ml} small title={`+${formatWater(ml, unit)}`} variant="secondary" onPress={() => add(ml)} style={{ flex: 1, paddingHorizontal: spacing.xs }} />
            ))}
            {last ? <IconButton icon="arrow-undo" color="accent" size={18} onPress={() => deleteWater(last.id)} label="Undo water" /> : null}
          </View>
        </View>
      </View>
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
  const { c } = useTheme();
  const goal = useSettings((s) => s.body.goal);
  const ch = change7 === null ? null : weightToDisplay(change7, unit);
  return (
    <Card enterIndex={enterIndex} onPress={() => router.push('/diet/weight')} style={{ gap: spacing.md }}>
      <CardTitle icon="scale-outline" tint="fat" title="Weight" right={<Ionicons name="chevron-forward" size={18} color={c.textMuted} />} />
      {latest ? (
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md }}>
          <View style={{ flex: 1, gap: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4 }}>
              <Odometer value={weightToDisplay(latest.weight_kg, unit).toFixed(1)} size={28} />
              <Text size="sm" color="textSecondary" style={{ marginBottom: 5 }}>
                {unit}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              {ch !== null ? <TrendArrow delta={ch} good={goal === 'gain' ? 'up' : goal === 'lose' ? 'down' : 'none'} size={14} /> : null}
              <Text size="xs" color={ch === null ? 'textMuted' : 'textSecondary'}>
                {ch === null ? `Logged ${formatShortDate(latest.date + 'T12:00:00')}` : `${ch > 0 ? '+' : ''}${trimNumber(ch, 1)} ${unit} vs last week`}
              </Text>
            </View>
          </View>
          <Sparkline values={spark.map((v) => weightToDisplay(v, unit))} width={110} height={44} color="fat" />
        </View>
      ) : (
        <View style={{ gap: spacing.sm }}>
          <Text size="sm" color="textSecondary">
            Log a few weigh-ins a week to see your trend.
          </Text>
          <Label color="accent">Tap to log your weight</Label>
        </View>
      )}
    </Card>
  );
}
