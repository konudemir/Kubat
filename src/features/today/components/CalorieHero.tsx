import { View } from 'react-native';

import { Card, Label, Odometer, ProgressBar, Text } from '@/components';
import type { DayProjection } from '@/features/burn/logic/projection';
import type { Macros } from '@/features/diet/types';
import { useProteinRange } from '@/features/diet/useProteinRange';
import type { DietTargets } from '@/lib/settings';
import { groupNumber } from '@/lib/units';
import { spacing, type ColorTokens } from '@/theme';
import { t } from '@/lib/i18n';
import { ProteinBar } from './ProteinBar';

/** The day's expected burn; `past` = the day is over, `typical` = some body details are missing. */
export type HeroBurn = DayProjection & { past: boolean; typical: boolean };

/** One clear number (calories left, or the day's burn when `burn` is given), a bar, protein with its personal range, then carbs + fat as small columns. */
export function CalorieHero({ total, targets, burn, onPress, enterIndex }: { total: Macros; targets: DietTargets; burn?: HeroBurn; onPress?: () => void; enterIndex?: number }) {
  const left = Math.round(targets.calories - total.calories);
  const over = left < 0;
  const range = useProteinRange();
  return (
    <Card tone="calories" outlined onPress={onPress} enterIndex={enterIndex} style={{ gap: spacing.md }}>
      {burn ? (
        <BurnTop eaten={total.calories} burn={burn} />
      ) : (
        <View>
          <Label>{over ? t('Calories over') : t('Calories left')}</Label>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing.xs }}>
            <Odometer value={groupNumber(Math.abs(left))} size="display" weight="bold" color={over ? 'warning' : 'text'} />
            <Text size="lg" weight="medium" color="textSecondary" style={{ paddingBottom: spacing.xs }}>
              kcal
            </Text>
          </View>
          <Text size="sm" color="textSecondary">
            {t('{eaten} eaten · {goal} goal', { eaten: groupNumber(total.calories), goal: groupNumber(targets.calories) })}
          </Text>
        </View>
      )}
      <ProgressBar value={total.calories} max={burn ? burn.burn : targets.calories} color="calories" track="surface" height={spacing.sm} />
      <ProteinBar eaten={total.protein_g} goal={targets.protein_g} range={range} />
      <View style={{ flexDirection: 'row', gap: spacing.lg }}>
        <MacroCol label={t('Carbs')} value={total.carbs_g} target={targets.carbs_g} color="carbs" />
        <MacroCol label={t('Fat')} value={total.fat_g} target={targets.fat_g} color="fat" />
      </View>
    </Card>
  );
}

/** Expected burn of the whole day, the deficit / surplus against what was eaten, and where the burn comes from. */
function BurnTop({ eaten, burn }: { eaten: number; burn: HeroBurn }) {
  const kcal = groupNumber(Math.abs(burn.balance));
  const surplus = burn.balance > 0;
  const nothingLogged = burn.past && eaten <= 0;
  const balance = surplus ? t('{kcal} kcal surplus', { kcal }) : burn.past ? t('{kcal} kcal deficit', { kcal }) : t('{kcal} kcal deficit so far', { kcal });
  const parts = [
    t('Resting {kcal}', { kcal: groupNumber(burn.resting) }),
    t('Steps {kcal}', { kcal: groupNumber(burn.steps) }),
    t('Workouts {kcal}', { kcal: groupNumber(burn.workouts) }),
  ];
  return (
    <View>
      <Label>{burn.past ? t('Burned that day (estimate)') : t('You will burn about')}</Label>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing.xs }}>
        <Odometer value={groupNumber(burn.burn)} size="display" weight="bold" color="text" />
        <Text size="lg" weight="medium" color="textSecondary" style={{ paddingBottom: spacing.xs }}>
          kcal
        </Text>
      </View>
      <Text size="md" weight="semibold" color={surplus ? 'warning' : 'text'}>
        {nothingLogged ? t('No food logged') : balance}
      </Text>
      <Text size="sm" color="textSecondary">
        {t('{eaten} eaten', { eaten: groupNumber(eaten) })}
      </Text>
      <Text size="xs" color="textSecondary">
        {parts.join(' · ')}
      </Text>
      {burn.typical ? (
        <Text size="xs" color="textSecondary">
          {t('Some of your details are missing, so typical values are used.')}
        </Text>
      ) : null}
    </View>
  );
}

/** "Protein / 92 / 150 g" with a thin bar in the macro's data color. */
export function MacroCol({ label, value, target, color }: { label: string; value: number; target: number; color: keyof ColorTokens }) {
  return (
    <View style={{ flex: 1, gap: spacing.xs, minWidth: 0 }}>
      <View>
        <Label numberOfLines={1}>{label}</Label>
        <Text size="xs" color="textSecondary" numberOfLines={1}>
          <Text size="md" weight="semibold">
            {Math.round(value)}
          </Text>
          {` / ${Math.round(target)} g`}
        </Text>
      </View>
      <ProgressBar value={value} max={target} color={color} track="surface" />
    </View>
  );
}
