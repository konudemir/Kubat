import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Card, Icon, IconButton, Num, Odometer, PressableScale, Sparkline, Text, TrendArrow } from '@/components';
import { useSettings } from '@/lib/settings';
import { addWater, deleteWater } from '@/features/diet/api/mutations';
import { CustomWaterSheet } from '@/features/diet/components/CustomWaterSheet';
import { WaterGlass } from '@/features/diet/components/WaterGlass';
import { toGoalWeight } from '@/features/goals/logic';
import { useGoals } from '@/features/goals/useGoals';
import type { WaterLogRow } from '@/lib/db-types';
import { formatShortDate } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { fixedNumber, formatWater, trimNumber, waterToDisplay, weightToDisplay, type WaterUnit, type WeightUnit } from '@/lib/units';
import { control, icon, radius, spacing, useTheme } from '@/theme';
import { t } from '@/lib/i18n';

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

/** One quick-log button: glass icon + amount. */
function WaterButton({ iconSize, label, onPress, a11y, custom }: { iconSize: number; label: string; onPress: () => void; a11y: string; custom?: boolean }) {
  const { c } = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      style={{ flex: 1, minHeight: control.lg, borderRadius: radius.md, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center', gap: spacing.xs, paddingVertical: spacing.sm }}>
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
  const goals = useGoals();
  const presets = { small: goals.waterSmallMl, large: goals.waterLargeMl };
  const last = logs[logs.length - 1];
  const unitLabel = unit === 'ml' ? 'ml' : 'fl oz';
  const add = (ml: number) => {
    haptic.tap();
    addWater(day, ml);
  };
  return (
    <Card tone="water" enterIndex={enterIndex} style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.lg }}>
        <WaterGlass fraction={goalMl > 0 ? total / goalMl : 0} />
        <View style={{ flex: 1 }}>
          <CardTitle title={t('Water')} right={last ? <IconButton icon="undo" color="textSecondary" onPress={() => deleteWater(last.id)} label={t('Undo last water')} /> : undefined} />
          <Num value={trimNumber(waterToDisplay(total, unit), 0)} unit={`/ ${trimNumber(waterToDisplay(goalMl, unit), 0)} ${unitLabel}`} size="xl" />
          <Text size="xs" color={total >= goalMl ? 'success' : 'textSecondary'}>
            {total >= goalMl ? t('Goal reached') : t('{amount} to go', { amount: formatWater(Math.max(0, goalMl - total), unit) })}
          </Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <WaterButton iconSize={icon.sm} label={formatWater(presets.small, unit)} a11y={t('Add small glass {amount}', { amount: formatWater(presets.small, unit) })} onPress={() => add(presets.small)} />
        <WaterButton iconSize={icon.lg} label={formatWater(presets.large, unit)} a11y={t('Add large glass {amount}', { amount: formatWater(presets.large, unit) })} onPress={() => add(presets.large)} />
        <WaterButton iconSize={icon.md} custom label={t('Custom')} a11y={t('Add a custom amount of water')} onPress={() => setCustom(true)} />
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
  const goalKg = useSettings((s) => s.body.goalWeightKg);
  const ch = change7 === null ? null : weightToDisplay(change7, unit);
  const left = latest && goal !== 'maintain' ? toGoalWeight(latest.weight_kg, goalKg) : null;
  return (
    <Card enterIndex={enterIndex} onPress={() => router.push('/diet/weight')} style={{ gap: spacing.sm }}>
      <CardTitle title={t('Weight')} right={<Icon name="chevron-right" size={icon.sm} tone="textMuted" />} />
      {latest ? (
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md }}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing.xs }}>
              <Odometer value={fixedNumber(weightToDisplay(latest.weight_kg, unit), 1)} size="xl" />
              <Text size="md" weight="medium" color="textSecondary" style={{ paddingBottom: spacing.xs }}>
                {unit}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
              {ch !== null ? <TrendArrow delta={ch} good={goal === 'gain' ? 'up' : goal === 'lose' ? 'down' : 'none'} /> : null}
              <Text size="xs" color={ch === null ? 'textMuted' : 'textSecondary'}>
                {ch === null ? t('Logged {date}', { date: formatShortDate(latest.date + 'T12:00:00') }) : t('{change} vs last week', { change: `${ch > 0 ? '+' : ''}${trimNumber(ch, 1)} ${unit}` })}
              </Text>
            </View>
            {left !== null ? (
              <Text size="xs" color="textSecondary">
                {left < 0.1 ? t('Goal weight reached') : t('{amount} to your goal', { amount: `${trimNumber(weightToDisplay(left, unit), 1)} ${unit}` })}
              </Text>
            ) : null}
          </View>
          <Sparkline values={spark.map((v) => weightToDisplay(v, unit))} width={spacing.xxl * 3} height={spacing.xxl + spacing.md} color="textSecondary" />
        </View>
      ) : (
        <Text size="sm" color="textSecondary">
          {t('No weigh-ins yet. Tap to log your weight.')}
        </Text>
      )}
    </Card>
  );
}
