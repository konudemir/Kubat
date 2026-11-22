import { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { radius, useTheme } from '@/theme';
import { ExerciseFigure } from '../figures/ExerciseFigure';
import { EXERCISE_FIGURES } from '../figures/poses';

/**
 * "Animates" an exercise by crossfading its start/end figure (drawn in code,
 * see figures/) in a loop. Custom exercises (no figure) show a placeholder icon.
 */
export function ExerciseAnimation({ exerciseId, size = 220, still = false }: { exerciseId: string; size?: number; still?: boolean }) {
  const { c } = useTheme();
  const frames = EXERCISE_FIGURES[exerciseId];
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!frames || still) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(900),
        Animated.timing(fade, { toValue: 1, duration: 450, useNativeDriver: true }),
        Animated.delay(900),
        Animated.timing(fade, { toValue: 0, duration: 450, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [frames, still, fade]);

  const box = { width: size, height: size * 0.75, borderRadius: radius.md, overflow: 'hidden' as const, backgroundColor: c.surfaceRaised };
  if (!frames) {
    return (
      <View style={[box, { alignItems: 'center', justifyContent: 'center' }]}>
        <Icon name="dumbbell" size={size / 4} color={c.textMuted} />
      </View>
    );
  }
  // Thumbnails (still) show the end position, which says more about the movement.
  return (
    <View style={box}>
      <Animated.View style={{ position: 'absolute', opacity: still ? 0 : Animated.subtract(1, fade) }}>
        <ExerciseFigure frame={frames[0]} width={size} />
      </Animated.View>
      <Animated.View style={{ position: 'absolute', opacity: still ? 1 : fade }}>
        <ExerciseFigure frame={frames[1]} width={size} />
      </Animated.View>
    </View>
  );
}
