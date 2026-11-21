import { View } from 'react-native';

import { radius, spacing, useTheme } from '@/theme';
import { Skeleton } from './States';

/** Card-shaped "working on it" placeholder (AI reading, export): pulsing lines, no gradient sweep. */
export function ShimmerCard({ lines = 3, height }: { lines?: number; height?: number }) {
  const { c } = useTheme();
  return (
    <View style={{ minHeight: height, borderRadius: radius.lg, backgroundColor: c.surface, padding: spacing.lg, gap: spacing.md }}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} height={spacing.md} width={`${85 - i * 18}%`} />
      ))}
    </View>
  );
}
