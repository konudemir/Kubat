import { View } from 'react-native';

import { Label, Text } from '@/components';
import { font } from '@/theme';

export function StatTile({ label, value, unit, big }: { label: string; value: string; unit?: string; big?: boolean }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
      <Label>{label}</Label>
      <Text weight="heavy" tabular style={{ fontSize: big ? font.display : font.xxl }}>
        {value}
      </Text>
      {unit ? (
        <Text size="xs" color="textSecondary">
          {unit}
        </Text>
      ) : null}
    </View>
  );
}
