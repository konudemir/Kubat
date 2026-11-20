import { View } from 'react-native';

import { Card, MacroBar, Odometer, Ring, Text } from '@/components';
import type { DietTargets } from '@/lib/settings';
import { spacing } from '@/theme';
import type { Macros } from '../types';

/** Calorie ring (remaining) + macro progress bars. */
export function DaySummary({ total, targets }: { total: Macros; targets: DietTargets }) {
  const remaining = Math.round(targets.calories - total.calories);
  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.lg }}>
        <Ring value={total.calories} max={targets.calories} size={124} stroke={12} color="calories" overColor="warning" celebrate>
          <Odometer value={Math.abs(remaining).toLocaleString('en-US')} size={24} color={remaining < 0 ? 'warning' : 'text'} />
          <Text size="xs" color="textSecondary">
            {remaining < 0 ? 'kcal over' : 'kcal left'}
          </Text>
        </Ring>
        <View style={{ flex: 1, gap: spacing.md }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text size="sm" color="textSecondary">
              Eaten
            </Text>
            <Text size="sm" weight="semibold" tabular>
              {Math.round(total.calories)} / {targets.calories} kcal
            </Text>
          </View>
          <MacroBar label="Protein" value={total.protein_g} target={targets.protein_g} color="protein" mode="left" badge />
          <MacroBar label="Carbs" value={total.carbs_g} target={targets.carbs_g} color="carbs" mode="left" />
          <MacroBar label="Fat" value={total.fat_g} target={targets.fat_g} color="fat" mode="left" />
        </View>
      </View>
      {total.fiber_g !== null || total.sugar_g !== null ? (
        <Text size="xs" color="textMuted" style={{ marginTop: spacing.sm }}>
          {total.fiber_g !== null ? `Fiber ${Math.round(total.fiber_g ?? 0)} g` : ''}
          {total.fiber_g !== null && total.sugar_g !== null ? ' · ' : ''}
          {total.sugar_g !== null ? `Sugar ${Math.round(total.sugar_g ?? 0)} g` : ''}
        </Text>
      ) : null}
    </Card>
  );
}
