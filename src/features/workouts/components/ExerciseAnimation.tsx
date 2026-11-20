import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';

import { radius, useTheme } from '@/theme';
import { EXERCISE_IMAGES } from '../exercises';

/**
 * "Animates" an exercise by crossfading its bundled start/end images in a loop.
 * Custom exercises (no images) show a placeholder icon.
 */
export function ExerciseAnimation({ exerciseId, size = 220, still = false }: { exerciseId: string; size?: number; still?: boolean }) {
  const { c } = useTheme();
  const imgs = EXERCISE_IMAGES[exerciseId];
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!imgs || still) return;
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
  }, [imgs, still, fade]);

  const box = { width: size, height: size * 0.75, borderRadius: radius.lg, overflow: 'hidden' as const, backgroundColor: c.white };
  if (!imgs) {
    return (
      <View style={[box, { backgroundColor: c.surfaceRaised, alignItems: 'center', justifyContent: 'center' }]}>
        <Ionicons name="barbell-outline" size={size / 4} color={c.textMuted} />
      </View>
    );
  }
  return (
    <View style={box}>
      <Image source={imgs[0]} style={{ position: 'absolute', width: '100%', height: '100%' }} contentFit="contain" />
      <Animated.View style={{ position: 'absolute', width: '100%', height: '100%', opacity: fade }}>
        <Image source={imgs[1]} style={{ width: '100%', height: '100%' }} contentFit="contain" />
      </Animated.View>
    </View>
  );
}
