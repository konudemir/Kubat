import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { fromDay, monthGrid, monthName, today } from '@/lib/dates';
import { radius, spacing, useTheme } from '@/theme';
import { IconButton } from './Button';
import { Sheet } from './Sheet';
import { Text } from './Text';

const DOW = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/** Month calendar picker in a bottom sheet. `marked` days get a dot. */
export function CalendarSheet({
  visible,
  value,
  onSelect,
  onClose,
  marked,
  title = 'Pick a date',
}: {
  visible: boolean;
  value: string;
  onSelect: (day: string) => void;
  onClose: () => void;
  marked?: Set<string>;
  title?: string;
}) {
  const { c } = useTheme();
  const init = fromDay(value);
  const [ym, setYm] = useState({ y: init.getFullYear(), m: init.getMonth() });
  const weeks = monthGrid(ym.y, ym.m);
  const t = today();
  const shift = (n: number) => {
    const d = new Date(ym.y, ym.m + n, 1);
    setYm({ y: d.getFullYear(), m: d.getMonth() });
  };
  return (
    <Sheet visible={visible} onClose={onClose} title={title}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconButton icon="chevron-back" onPress={() => shift(-1)} label="Previous month" />
        <Text weight="semibold" size="lg">
          {monthName(ym.m)} {ym.y}
        </Text>
        <IconButton icon="chevron-forward" onPress={() => shift(1)} label="Next month" />
      </View>
      <View style={{ flexDirection: 'row' }}>
        {DOW.map((d, i) => (
          <Text key={i} size="xs" color="textMuted" align="center" style={{ flex: 1 }}>
            {d}
          </Text>
        ))}
      </View>
      {weeks.map((w, i) => (
        <View key={i} style={{ flexDirection: 'row' }}>
          {w.map((day, j) => {
            const sel = day === value;
            const isToday = day === t;
            return (
              <Pressable
                key={j}
                disabled={!day}
                onPress={() => day && (onSelect(day), onClose())}
                style={{ flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                {day ? (
                  <View
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: radius.pill,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: sel ? c.accent : c.transparent,
                      borderWidth: isToday && !sel ? 1 : 0,
                      borderColor: c.accent,
                    }}>
                    <Text weight={sel ? 'bold' : 'regular'} color={sel ? 'onAccent' : 'text'}>
                      {Number(day.slice(8))}
                    </Text>
                    {marked?.has(day) && !sel ? (
                      <View style={{ position: 'absolute', bottom: 4, width: 4, height: 4, borderRadius: 2, backgroundColor: c.accent }} />
                    ) : null}
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      ))}
      <View style={{ height: spacing.sm }} />
    </Sheet>
  );
}
