import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';

import { Button, Card, ProgressBar, Text } from '@/components';
import type { WaterLogRow } from '@/lib/db-types';
import { formatWater, waterFromDisplay, type WaterUnit } from '@/lib/units';
import { spacing, useTheme } from '@/theme';
import * as Haptics from 'expo-haptics';
import { addWater, deleteWater } from '../api/mutations';

export function WaterCard({ day, logs, goalMl, unit }: { day: string; logs: WaterLogRow[]; goalMl: number; unit: WaterUnit }) {
  const { c } = useTheme();
  const total = logs.reduce((s, l) => s + Number(l.amount_ml), 0);
  const quick = unit === 'ml' ? [250, 500] : [waterFromDisplay(8, 'floz'), waterFromDisplay(16, 'floz')];
  const last = logs[logs.length - 1];
  const add = (ml: number) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    addWater(day, ml);
  };
  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm }}>
        <Ionicons name="water" size={20} color={c.water} />
        <Text weight="semibold" style={{ flex: 1 }}>
          Water
        </Text>
        <Text color="textSecondary" tabular>
          {formatWater(total, unit)} / {formatWater(goalMl, unit)}
        </Text>
      </View>
      <ProgressBar value={total} max={goalMl} color="water" height={10} />
      <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
        {quick.map((ml) => (
          <Button key={ml} title={`+${formatWater(ml, unit)}`} variant="secondary" onPress={() => add(ml)} style={{ flex: 1 }} />
        ))}
        {last ? <Button title="Undo" variant="ghost" icon="arrow-undo" onPress={() => deleteWater(last.id)} /> : null}
      </View>
    </Card>
  );
}
