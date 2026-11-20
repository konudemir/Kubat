import { Pressable, View } from 'react-native';
import { Directions, Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeIn } from 'react-native-reanimated';

import { haptic } from '@/lib/haptics';
import { monthGrid, today } from '@/lib/dates';
import { radius, spacing, useTheme, type ColorTokens } from '@/theme';
import { Text } from './Text';

const DOW = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

type Props = {
  year: number;
  month: number;
  selected?: string | null;
  onSelect: (day: string) => void;
  onLongPress?: (day: string) => void;
  /** Swipe left/right: +1 / -1 month. */
  onShift?: (n: 1 | -1) => void;
  /** Colored dots under a day (max 3 shown). */
  dots?: (day: string) => (keyof ColorTokens)[];
  /** Disable days after this one (e.g. future). */
  maxDay?: string;
  cellHeight?: number;
};

/** Month grid (Monday first) with selection, today ring, marker dots and swipe-to-change-month. */
export function MonthGrid({ year, month, selected, onSelect, onLongPress, onShift, dots, maxDay, cellHeight = 48 }: Props) {
  const { c } = useTheme();
  const weeks = monthGrid(year, month);
  const t = today();
  const swipe = Gesture.Exclusive(
    Gesture.Fling()
      .direction(Directions.LEFT)
      .runOnJS(true)
      .onEnd(() => onShift?.(1)),
    Gesture.Fling()
      .direction(Directions.RIGHT)
      .runOnJS(true)
      .onEnd(() => onShift?.(-1)),
  );
  return (
    <GestureDetector gesture={swipe}>
      <Animated.View key={`${year}-${month}`} entering={FadeIn.duration(220)} collapsable={false}>
        <View style={{ flexDirection: 'row', marginBottom: spacing.xs }}>
          {DOW.map((d, i) => (
            <Text key={i} size="xs" weight="semibold" color="textMuted" align="center" style={{ flex: 1 }}>
              {d}
            </Text>
          ))}
        </View>
        {weeks.map((w, i) => (
          <View key={i} style={{ flexDirection: 'row' }}>
            {w.map((day, j) => {
              const sel = !!day && day === selected;
              const isToday = day === t;
              const disabled = !day || (maxDay ? day > maxDay : false);
              const ds = day && dots ? dots(day).slice(0, 3) : [];
              return (
                <Pressable
                  key={j}
                  disabled={disabled}
                  onPress={() => {
                    if (!day) return;
                    haptic.select();
                    onSelect(day);
                  }}
                  onLongPress={day && onLongPress ? () => onLongPress(day) : undefined}
                  style={{ flex: 1, height: cellHeight, alignItems: 'center', justifyContent: 'center', opacity: day && disabled ? 0.35 : 1 }}>
                  {day ? (
                    <View
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: radius.pill,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: sel ? c.accent : c.transparent,
                        borderWidth: isToday && !sel ? 1.5 : 0,
                        borderColor: c.accent,
                      }}>
                      <Text weight={sel || isToday ? 'bold' : 'medium'} color={sel ? 'onAccent' : 'text'} tabular>
                        {Number(day.slice(8))}
                      </Text>
                      {ds.length ? (
                        <View style={{ position: 'absolute', bottom: 3, flexDirection: 'row', gap: 2 }}>
                          {ds.map((k, n) => (
                            <View key={n} style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: sel ? c.onAccent : c[k] }} />
                          ))}
                        </View>
                      ) : null}
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        ))}
      </Animated.View>
    </GestureDetector>
  );
}
