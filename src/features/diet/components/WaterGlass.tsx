import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming, cancelAnimation } from 'react-native-reanimated';
import Svg, { ClipPath, Defs, Path } from 'react-native-svg';

import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme';

const APath = Animated.createAnimatedComponent(Path);
const W = 58;
const H = 82;
const GLASS = `M5,4 L${W - 5},4 L${W - 11},${H - 6} Q${W - 12},${H - 2} ${W - 16},${H - 2} L16,${H - 2} Q12,${H - 2} 11,${H - 6} Z`;

function Drop({ i, go }: { i: number; go: number }) {
  const { c } = useTheme();
  const tv = useSharedValue(0);
  useEffect(() => {
    if (!go) return;
    tv.value = 0;
    tv.value = withDelay(i * 30, withTiming(1, { duration: 700, easing: Easing.out(Easing.quad) }));
  }, [go, i, tv]);
  const dx = (i - 2.5) * 9;
  const style = useAnimatedStyle(() => ({
    opacity: tv.value === 0 ? 0 : 1 - tv.value,
    transform: [{ translateX: dx * tv.value }, { translateY: -34 * Math.sin(Math.PI * Math.min(1, tv.value * 1.2)) }, { scale: 1 - tv.value * 0.4 }],
  }));
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 4, left: W / 2 - 3, width: 6, height: 6, borderRadius: 3, backgroundColor: c.water }, style]} />;
}

/** Glass whose water level springs to `fraction` with a gentle wave; splashes when the goal is reached. */
export function WaterGlass({ fraction }: { fraction: number }) {
  const { c } = useTheme();
  const reduce = useReducedMotion();
  const level = useSharedValue(0);
  const phase = useSharedValue(0);
  const amp = useSharedValue(1.5);
  const prev = useRef(fraction);
  const [splash, setSplash] = useState(0);

  useEffect(() => {
    level.value = withSpring(Math.min(1, Math.max(0, fraction)), { damping: 14, stiffness: 90 });
    if (fraction !== prev.current && !reduce) amp.value = withSequence(withTiming(5, { duration: 180 }), withTiming(1.5, { duration: 1400 }));
    if (fraction >= 1 && prev.current < 1) {
      haptic.success();
      if (!reduce) setSplash((n) => n + 1);
    }
    prev.current = fraction;
  }, [fraction, reduce, level, amp]);

  useEffect(() => {
    if (reduce) return undefined;
    phase.value = withRepeat(withTiming(Math.PI * 2, { duration: 2200, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(phase);
  }, [reduce, phase]);

  const props = useAnimatedProps(() => {
    const top = 8;
    const y0 = H - 4 - level.value * (H - 4 - top);
    let d = `M0,${y0}`;
    for (let x = 0; x <= W; x += 4) d += ` L${x},${y0 + Math.sin((x / W) * Math.PI * 2.4 + phase.value) * (level.value > 0.01 ? amp.value : 0)}`;
    return { d: `${d} L${W},${H} L0,${H} Z` };
  });

  return (
    <View style={{ width: W, height: H }}>
      <Svg width={W} height={H}>
        <Defs>
          <ClipPath id="glassClip">
            <Path d={GLASS} />
          </ClipPath>
        </Defs>
        <Path d={GLASS} fill={c.surfaceRaised} />
        <APath animatedProps={props} fill={c.water} fillOpacity={0.85} clipPath="url(#glassClip)" />
        <Path d={GLASS} fill="none" stroke={c.textMuted} strokeWidth={2} strokeLinejoin="round" />
      </Svg>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <Drop key={i} i={i} go={splash} />
      ))}
    </View>
  );
}
