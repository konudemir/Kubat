import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { font, leading, type ColorTokens, weight as fw } from '@/theme';
import { Text } from './Text';

const ROLL_MS = 520;
const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

function DigitColumn({ digit, size, lineH, color, weight, delay }: { digit: number; size: keyof typeof font; lineH: number; color: keyof ColorTokens; weight: keyof typeof fw; delay: number }) {
  const y = useSharedValue(0);
  useEffect(() => {
    y.value = withDelay(delay, withTiming(-digit * lineH, { duration: ROLL_MS, easing: Easing.out(Easing.cubic) }));
  }, [digit, lineH, delay, y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return (
    <View style={{ height: lineH, overflow: 'hidden' }}>
      <Animated.View style={style}>
        {DIGITS.map((d) => (
          <Text key={d} size={size} weight={weight} color={color} maxFontSizeMultiplier={1} style={{ height: lineH }}>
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
export function Odometer({ value, size = 'xl', color = 'text', weight = 'semibold' }: { value: string; size?: keyof typeof font; color?: keyof ColorTokens; weight?: keyof typeof fw }) {
  const lineH = leading[size];
  const chars = value.split('');
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', height: lineH }} accessible accessibilityLabel={value}>
      {chars.map((ch, i) => {
        // key from the right so columns keep their state when the length changes
        const key = `${chars.length - i}`;
        if (ch >= '0' && ch <= '9') return <DigitColumn key={key} digit={Number(ch)} size={size} lineH={lineH} color={color} weight={weight} delay={(chars.length - i) * 30} />;
        return (
          <Text key={key + ch} size={size} weight={weight} color={color} maxFontSizeMultiplier={1}>
            {ch}
          </Text>
        );
      })}
    </View>
  );
}
