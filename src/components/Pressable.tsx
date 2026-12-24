import { useMemo } from 'react';
import { Pressable as RNPressable, type PressableProps } from 'react-native';

import { guardPress } from '@/lib/navGuard';

/**
 * React Native's Pressable, except that taps are ignored while another screen
 * is opening or closing (lib/navGuard.ts), so an impatient second tap never
 * opens, saves or deletes twice. Use this everywhere instead of the original.
 */
export function Pressable({ onPress, onLongPress, ...rest }: PressableProps) {
  const press = useMemo(() => guardPress(onPress), [onPress]);
  const long = useMemo(() => guardPress(onLongPress), [onLongPress]);
  return <RNPressable {...rest} onPress={press} onLongPress={long} />;
}
