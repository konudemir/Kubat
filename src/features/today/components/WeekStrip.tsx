import { View } from 'react-native';

import { PressableScale, Text } from '@/components';
import { fromDay, today } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { radius, spacing, useTheme } from '@/theme';

const DOW = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const DOT = spacing.xs + 1;

/**
 * Mon–Sun strip. Selected day = inverted (text color fill); today = bold
 * number; a dot marks days with any log. Long-press opens the full day.
 */
export function WeekStrip({ days, selected, logged, onSelect, onLongPress }: { days: string[]; selected: string; logged: ReadonlySet<string>; onSelect: (d: string) => void; onLongPress?: (d: string) => void }) {
  const { c } = useTheme();
  const t = today();
  return (
    <View style={{ flexDirection: 'row', gap: spacing.xs }}>
      {days.map((d, i) => {
        const sel = d === selected;
        const isToday = d === t;
        const future = d > t;
        return (
          <PressableScale
            key={d}
            accessibilityRole="button"
            accessibilityState={{ selected: sel }}
            accessibilityLabel={d}
            onPress={() => {
              if (!sel) haptic.select();
              onSelect(d);
            }}
            onLongPress={
              onLongPress
                ? () => {
                    haptic.tap();
                    onLongPress(d);
                  }
                : undefined
            }
            style={{ flex: 1, alignItems: 'center', paddingVertical: spacing.sm, borderRadius: radius.md, backgroundColor: sel ? c.text : c.transparent, gap: spacing.xs }}>
            <Text size="xs" weight="medium" color={sel ? 'bg' : 'textMuted'}>
              {DOW[i]}
            </Text>
            <Text size="md" weight={isToday || sel ? 'bold' : 'medium'} color={sel ? 'bg' : future ? 'textMuted' : 'text'}>
              {fromDay(d).getDate()}
            </Text>
            <View style={{ width: DOT, height: DOT, borderRadius: radius.pill, backgroundColor: logged.has(d) ? (sel ? c.bg : c.accent) : c.transparent }} />
          </PressableScale>
        );
      })}
    </View>
  );
}
