import { View } from 'react-native';

import { Label, Text } from '@/components';


export function StatTile({ label, value, unit, big }: { label: string; value: string; unit?: string; big?: boolean }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Label>{label}</Label>
      <Text weight="bold" size={big ? 'display' : 'xl'}>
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
