import { Text, type TextProps } from './Text';

/**
 * Formatted number. Kept as a component for call-site compatibility, but no
 * longer counts up: numbers don't animate unless they carry meaning
 * (calories use <Odometer>).
 */
export function AnimatedNumber({ value, format = (n) => String(Math.round(n)), ...text }: { value: number; duration?: number; format?: (n: number) => string } & TextProps) {
  return <Text {...text}>{format(value)}</Text>;
}
