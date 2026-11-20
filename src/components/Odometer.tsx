import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';

import { type ColorTokens, weight as fw } from '@/theme';
import { Text } from './Text';

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

function DigitColumn({ digit, size, lineH, color, weight, delay }: { digit: number; size: number; lineH: number; color: keyof ColorTokens; weight: keyof typeof fw; delay: number }) {
  const y = useSharedValue(0);
  useEffect(() => {
    y.value = withDelay(delay, withSpring(-digit * lineH, { damping: 16, stiffness: 140, mass: 0.8 }));
  }, [digit, lineH, delay, y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return (
    <View style={{ height: lineH, overflow: 'hidden' }}>
      <Animated.View style={style}>
        {DIGITS.map((d) => (
          <Text key={d} weight={weight} color={color} tabular style={{ fontSize: size, lineHeight: lineH, height: lineH }}>
            {d}
          </Text>
        ))}
      </Animated.View>
    </View>
  );
}

/**
 * Odometer-style number: each digit rolls to its new value (from 0 on mount).
 * Pass a pre-formatted string ("1,240", "78.4"); non-digits are static.
 * Reanimated springs follow the system reduce-motion setting (jump to value).
 */
export function Odometer({ value, size = 28, color = 'text', weight = 'heavy' }: { value: string; size?: number; color?: keyof ColorTokens; weight?: keyof typeof fw }) {
  const lineH = Math.round(size * 1.22);
  const chars = value.split('');
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', height: lineH }} accessible accessibilityLabel={value}>
      {chars.map((ch, i) => {
        // key from the right so columns keep their state when the length changes
        const key = `${chars.length - i}`;
        if (ch >= '0' && ch <= '9') return <DigitColumn key={key} digit={Number(ch)} size={size} lineH={lineH} color={color} weight={weight} delay={(chars.length - i) * 35} />;
        return (
          <Text key={key + ch} weight={weight} color={color} style={{ fontSize: size, lineHeight: lineH }}>
            {ch}
          </Text>
        );
      })}
    </View>
  );
}
