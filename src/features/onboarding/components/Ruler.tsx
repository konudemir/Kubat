import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, FlatList, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { haptic } from '@/lib/haptics';
import { font, radius, type ColorTokens, useTheme } from '@/theme';
import { FONT_FAMILY, useFontsReady } from '@/theme/fonts';
import { isMultiple } from '../logic/ruler';

const TICK = 12;
const SPREAD = 6 * TICK;
/** Minimum time between two haptic ticks while scrolling (ms). */
const HAPTIC_GAP = 70;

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
  /** Background behind the ruler (for the soft edge fades). */
  fadeColor?: keyof ColorTokens;
  /** true while the user drags / the ruler glides. */
  onActiveChange?: (active: boolean) => void;
};

const snap = (v: number, min: number, max: number, step: number) => Math.min(max, Math.max(min, Math.round((v - min) / step) * step + min));

/** One tick: grows and brightens as it nears the center (native-driver interpolation of the scroll offset). */
function Tick({ i, x, major, mid, label, height }: { i: number; x: Animated.Value; major: boolean; mid: boolean; label: string | null; height: number }) {
  const { c } = useTheme();
  const fontsReady = useFontsReady((s) => s.ready);
  const center = i * TICK;
  const input = [center - SPREAD, center, center + SPREAD];
  const h = major ? 30 : mid ? 22 : 14;
  const grow = x.interpolate({ inputRange: input, outputRange: [1, 1.55, 1], extrapolate: 'clamp' });
  const shift = x.interpolate({ inputRange: input, outputRange: [0, h * 0.275, 0], extrapolate: 'clamp' });
  const opacity = x.interpolate({ inputRange: input, outputRange: [0.4, 1, 0.4], extrapolate: 'clamp' });
  return (
    <View style={{ width: TICK, height, alignItems: 'center' }}>
      <Animated.View
        style={{
          width: major ? 2.5 : 1.5,
          height: h,
          marginTop: 6,
          borderRadius: 2,
          backgroundColor: major ? c.text : c.textSecondary,
          opacity,
          transform: [{ translateY: shift }, { scaleY: grow }],
        }}
      />
      {label !== null ? (
        <Animated.Text
          numberOfLines={1}
          style={[
            { position: 'absolute', top: 48, width: 60, maxWidth: 60, left: TICK / 2 - 30, textAlign: 'center', fontSize: font.xs, color: c.textSecondary, opacity },
            fontsReady ? { fontFamily: FONT_FAMILY.medium } : null,
          ]}>
          {label}
        </Animated.Text>
      ) : null}
    </View>
  );
}

/**
 * Horizontal scrolling ruler with a fixed center indicator. Snaps to `step`;
 * ticks near the center grow (smooth, native driver); soft fades at the edges.
 * Haptics: a light tick every 5 steps while scrolling (throttled) + one when it settles.
 * Virtualized (FlatList) so long ranges stay cheap.
 */
export function Ruler({ min, max, step, value, onChange, labelEvery = 10, formatLabel = (v) => String(v), width, height = 74, fadeColor = 'bg', onActiveChange }: Props) {
  const { c } = useTheme();
  const list = useRef<FlatList<number>>(null);
  const count = Math.round((max - min) / step) + 1;
  const data = useMemo(() => Array.from({ length: count }, (_, i) => i), [count]);
  const startIdx = Math.round((snap(value, min, max, step) - min) / step);
  const last = useRef(startIdx);
  const lastHaptic = useRef(0);
  const dragging = useRef(false);
  const [x] = useState(() => new Animated.Value(startIdx * TICK));
  const pad = Math.max(0, width / 2 - TICK / 2);
  const hapticEvery = Math.max(1, Math.round(labelEvery / 2));

  // Follow outside value changes (unit switch, defaults) when not dragging.
  useEffect(() => {
    const idx = Math.round((snap(value, min, max, step) - min) / step);
    if (dragging.current || idx === last.current) return;
    last.current = idx;
    list.current?.scrollToOffset({ offset: idx * TICK, animated: false });
  }, [value, min, max, step]);

  const onScrollJS = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.min(count - 1, Math.max(0, Math.round(e.nativeEvent.contentOffset.x / TICK)));
    if (idx === last.current) return;
    const from = last.current;
    last.current = idx;
    const now = Date.now();
    const band = hapticEvery * step;
    const crossed = Math.floor((min + from * step) / band + 1e-9) !== Math.floor((min + idx * step) / band + 1e-9);
    if (crossed && now - lastHaptic.current > HAPTIC_GAP) {
      lastHaptic.current = now;
      haptic.select();
    }
    onChange(Math.round((min + idx * step) * 100) / 100);
  };

  const setActive = (a: boolean) => {
    dragging.current = a;
    onActiveChange?.(a);
  };
  const settle = () => {
    if (!dragging.current) return;
    setActive(false);
    haptic.select();
  };

  const fadeW = Math.min(56, width / 5);
  const fc = c[fadeColor];
  return (
    <View style={{ height, width }}>
      <Animated.FlatList
        ref={list}
        horizontal
        data={data}
        keyExtractor={(i) => String(i)}
        showsHorizontalScrollIndicator={false}
        snapToInterval={TICK}
        decelerationRate="fast"
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x } } }], { useNativeDriver: true, listener: onScrollJS })}
        scrollEventThrottle={16}
        onScrollBeginDrag={() => setActive(true)}
        onMomentumScrollEnd={settle}
        onScrollEndDrag={(e) => {
          // no momentum (slow release) -> settled now
          if (Math.abs(e.nativeEvent.velocity?.x ?? 0) < 0.05) settle();
        }}
        contentContainerStyle={{ paddingHorizontal: pad }}
        getItemLayout={(_, i) => ({ length: TICK, offset: pad + i * TICK, index: i })}
        initialNumToRender={Math.ceil(width / TICK) + 10}
        windowSize={7}
        onLayout={() => list.current?.scrollToOffset({ offset: last.current * TICK, animated: false })}
        renderItem={({ item: i }) => {
          // Majors/mids sit on round values (170, 175, 180…) regardless of where the range starts.
          const v = Math.round((min + i * step) * 100) / 100;
          const major = isMultiple(v, labelEvery * step);
          const mid = !major && isMultiple(v, hapticEvery * step);
          return <Tick i={i} x={x} major={major} mid={mid} height={height} label={major ? formatLabel(v) : null} />;
        }}
      />
      <Svg pointerEvents="none" width={width} height={height} style={{ position: 'absolute', top: 0, left: 0 }}>
        <Defs>
          <LinearGradient id="rulerFadeL" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={fc} stopOpacity={1} />
            <Stop offset="1" stopColor={fc} stopOpacity={0} />
          </LinearGradient>
          <LinearGradient id="rulerFadeR" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={fc} stopOpacity={0} />
            <Stop offset="1" stopColor={fc} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={fadeW} height={height} fill="url(#rulerFadeL)" />
        <Rect x={width - fadeW} y={0} width={fadeW} height={height} fill="url(#rulerFadeR)" />
      </Svg>
      <View pointerEvents="none" style={{ position: 'absolute', left: width / 2 - 2, top: 0, width: 4, height: 50, borderRadius: radius.pill, backgroundColor: c.accent }} />
    </View>
  );
}
