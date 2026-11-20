import { View } from 'react-native';

import { Card, Label, MacroBar, Odometer, Ring, Text } from '@/components';
import type { Macros } from '@/features/diet/types';
import type { DietTargets } from '@/lib/settings';
import { spacing } from '@/theme';

/** Hero: big calorie ring counting up to "kcal left" + three slim macro bars ("g left"). */
export function CalorieHero({ total, targets, onPress, enterIndex }: { total: Macros; targets: DietTargets; onPress?: () => void; enterIndex?: number }) {
  const left = Math.round(targets.calories - total.calories);
  const over = left < 0;
  return (
    <Card onPress={onPress} enterIndex={enterIndex} style={{ gap: spacing.lg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.lg }}>
        <Ring value={total.calories} max={targets.calories} size={136} stroke={13} color="calories" overColor="warning" celebrate>
          <Odometer value={Math.abs(left).toLocaleString('en-US')} size={26} color={over ? 'warning' : 'text'} />
          <Text size="xs" weight="medium" color="textSecondary">
            {over ? 'kcal over' : 'kcal left'}
          </Text>
        </Ring>
        <View style={{ flex: 1, gap: spacing.md }}>
          <View>
            <Label>Eaten</Label>
            <Text size="xl" weight="heavy" tabular numberOfLines={1}>
              {Math.round(total.calories)}
              <Text size="sm" color="textSecondary">{` / ${targets.calories} kcal`}</Text>
            </Text>
          </View>
          <MacroBar label="Protein" value={total.protein_g} target={targets.protein_g} color="protein" mode="left" badge />
          <MacroBar label="Carbs" value={total.carbs_g} target={targets.carbs_g} color="carbs" mode="left" />
          <MacroBar label="Fat" value={total.fat_g} target={targets.fat_g} color="fat" mode="left" />
        </View>
      </View>
    </Card>
  );
}
