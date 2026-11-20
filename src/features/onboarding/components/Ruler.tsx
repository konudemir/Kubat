import { useEffect, useMemo, useRef } from 'react';
import { FlatList, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';

import { Text } from '@/components';
import { haptic } from '@/lib/haptics';
import { radius, useTheme } from '@/theme';

const TICK = 12;

type Props = {
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
  /** Label every n ticks (default 10). */
  labelEvery?: number;
  formatLabel?: (v: number) => string;
  width: number;
  height?: number;
};

const snap = (v: number, min: number, max: number, step: number) => Math.min(max, Math.max(min, Math.round((v - min) / step) * step + min));

/**
 * Horizontal scrolling ruler with a fixed center indicator. Snaps to `step`,
 * selection haptic on every tick. Virtualized (FlatList) so long ranges stay cheap.
 */
export function Ruler({ min, max, step, value, onChange, labelEvery = 10, formatLabel = (v) => String(v), width, height = 76 }: Props) {
  const { c } = useTheme();
  const list = useRef<FlatList<number>>(null);
  const count = Math.round((max - min) / step) + 1;
  const data = useMemo(() => Array.from({ length: count }, (_, i) => i), [count]);
  const last = useRef(Math.round((snap(value, min, max, step) - min) / step));
  const dragging = useRef(false);
  const pad = Math.max(0, width / 2 - TICK / 2);

  // Follow outside value changes (unit switch, defaults) when not dragging.
  useEffect(() => {
    const idx = Math.round((snap(value, min, max, step) - min) / step);
    if (dragging.current || idx === last.current) return;
    last.current = idx;
    list.current?.scrollToOffset({ offset: idx * TICK, animated: false });
  }, [value, min, max, step]);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.min(count - 1, Math.max(0, Math.round(e.nativeEvent.contentOffset.x / TICK)));
    if (idx === last.current) return;
    last.current = idx;
    haptic.select();
    onChange(Math.round((min + idx * step) * 100) / 100);
  };

  return (
    <View style={{ height, width }}>
      <FlatList
        ref={list}
        horizontal
        data={data}
        keyExtractor={(i) => String(i)}
        showsHorizontalScrollIndicator={false}
        snapToInterval={TICK}
        decelerationRate="fast"
        onScroll={onScroll}
        scrollEventThrottle={16}
        onScrollBeginDrag={() => (dragging.current = true)}
        onMomentumScrollEnd={() => (dragging.current = false)}
        onScrollEndDrag={() => setTimeout(() => (dragging.current = false), 400)}
        contentContainerStyle={{ paddingHorizontal: pad }}
        getItemLayout={(_, i) => ({ length: TICK, offset: pad + i * TICK, index: i })}
        initialNumToRender={Math.ceil(width / TICK) + 10}
        windowSize={7}
        onLayout={() => list.current?.scrollToOffset({ offset: last.current * TICK, animated: false })}
        renderItem={({ item: i }) => {
          const major = i % labelEvery === 0;
          const mid = !major && i % Math.max(1, Math.round(labelEvery / 2)) === 0;
          return (
            <View style={{ width: TICK, height, alignItems: 'center' }}>
              <View style={{ width: major ? 2.5 : 1.5, height: major ? 34 : mid ? 24 : 14, borderRadius: 2, backgroundColor: major ? c.text : c.textMuted, marginTop: 6 }} />
              {major ? (
                <Text size="xs" color="textSecondary" numberOfLines={1} style={{ position: 'absolute', top: 46, width: 60, maxWidth: 60, left: TICK / 2 - 30, textAlign: 'center' }}>
                  {formatLabel(Math.round((min + i * step) * 100) / 100)}
                </Text>
              ) : null}
            </View>
          );
        }}
      />
      <View pointerEvents="none" style={{ position: 'absolute', left: width / 2 - 2, top: 0, width: 4, height: 46, borderRadius: radius.pill, backgroundColor: c.accent }} />
    </View>
  );
}
