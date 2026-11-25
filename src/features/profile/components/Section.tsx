import { View } from 'react-native';

import { Card, Label, Rows } from '@/components';
import { spacing } from '@/theme';

/** Settings group: small label above a card of rows (no icon tiles, no tints). */
export function Section({ title, children, sheets }: { title: string; children: React.ReactNode; enterIndex?: number; sheets?: React.ReactNode }) {
  return (
    <View style={{ gap: spacing.sm }}>
      <Label style={{ paddingHorizontal: spacing.lg }}>{title}</Label>
      <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
        <Rows inset>{children}</Rows>
      </Card>
      {sheets}
    </View>
  );
}
