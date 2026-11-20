import { View } from 'react-native';

import { PressableScale, Text } from '@/components';
import { fromDay, today } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { radius, spacing, useTheme } from '@/theme';

const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Mon–Sun day pills; a dot marks days with any log; tap to select. */
/** Long-press a day to open its full day view. */
export function WeekStrip({ days, selected, logged, onSelect, onLongPress }: { days: string[]; selected: string; logged: ReadonlySet<string>; onSelect: (d: string) => void; onLongPress?: (d: string) => void }) {
  const { c } = useTheme();
  const t = today();
  return (
    <View style={{ flexDirection: 'row', gap: spacing.xs + 2 }}>
      {days.map((d, i) => {
        const sel = d === selected;
        const isToday = d === t;
        const future = d > t;
        return (
          <PressableScale
            key={d}
            accessibilityRole="button"
            accessibilityLabel={d}
            onPress={() => {
              if (!sel) haptic.select();
              onSelect(d);
            }}
            onLongPress={
              onLongPress
                ? () => {
                    haptic.medium();
                    onLongPress(d);
                  }
                : undefined
            }
            style={{
              flex: 1,
              alignItems: 'center',
              paddingVertical: spacing.sm,
              borderRadius: radius.lg,
              backgroundColor: sel ? c.accent : c.surface,
              borderWidth: 1,
              borderColor: sel ? c.accent : isToday ? c.accent : c.border,
              opacity: future && !sel ? 0.55 : 1,
              gap: 2,
            }}>
            <Text size="xs" weight="medium" color={sel ? 'onAccent' : 'textSecondary'} style={{ fontSize: 10.5 }}>
              {DOW[i]}
            </Text>
            <Text size="md" weight="bold" tabular color={sel ? 'onAccent' : 'text'}>
              {fromDay(d).getDate()}
            </Text>
            <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: logged.has(d) ? (sel ? c.onAccent : c.accent) : c.transparent }} />
          </PressableScale>
        );
      })}
    </View>
  );
}
