import { View } from 'react-native';
import { Directions, Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeIn } from 'react-native-reanimated';

import { haptic } from '@/lib/haptics';
import { monthGrid, today, weekdayInitials } from '@/lib/dates';
import { radius, spacing, touch, useTheme, type ColorTokens } from '@/theme';
import { DayRing, type RingSpec } from './DayRing';
import { Text } from './Text';
import { Pressable } from './Pressable';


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
  /** Goal ring around a day (calendar). With rings, selection/today become an inner disc. */
  ring?: (day: string) => RingSpec | null;
  /** Disable days after this one (e.g. future). */
  maxDay?: string;
  cellHeight?: number;
};

/** Month grid (Monday first) with selection, today ring, marker dots and swipe-to-change-month. */
export function MonthGrid({ year, month, selected, onSelect, onLongPress, onShift, dots, ring, maxDay, cellHeight = 48 }: Props) {
  const { c } = useTheme();
  const weeks = monthGrid(year, month);
  const tv = today();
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
          {weekdayInitials().map((d, i) => (
            <Text key={i} size="xs" weight="semibold" color="textMuted" align="center" style={{ flex: 1 }}>
              {d}
            </Text>
          ))}
        </View>
        {weeks.map((w, i) => (
          <View key={i} style={{ flexDirection: 'row' }}>
            {w.map((day, j) => {
              const sel = !!day && day === selected;
              const isToday = day === tv;
              const disabled = !day || (maxDay ? day > maxDay : false);
              const ds = day && dots ? dots(day).slice(0, 3) : [];
              const rs = day && ring ? ring(day) : null;
              const size = touch.min - spacing.xs;
              const inner = ring ? size - spacing.md : size;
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
                    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
                      {rs ? (
                        <View style={{ position: 'absolute' }}>
                          <DayRing spec={rs} size={size} />
                        </View>
                      ) : null}
                      <View
                        style={{
                          width: inner,
                          height: inner,
                          borderRadius: radius.pill,
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: sel ? c.text : isToday ? c.surfaceRaised : c.transparent,
                        }}>
                        <Text size={ring ? 'sm' : 'md'} weight={sel || isToday ? 'bold' : 'medium'} color={sel ? 'bg' : 'text'}>
                          {Number(day.slice(8))}
                        </Text>
                      </View>
                      {ds.length ? (
                        <View style={{ position: 'absolute', bottom: ring ? spacing.xs + spacing.xs / 2 : spacing.xs, flexDirection: 'row', gap: spacing.xs / 2 }}>
                          {ds.map((k, n) => (
                            <View key={n} style={{ width: spacing.xs + 1, height: spacing.xs + 1, borderRadius: radius.pill, backgroundColor: sel ? c.bg : c[k] }} />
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
