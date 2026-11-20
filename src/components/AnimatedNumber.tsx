import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

import { Text, type TextProps } from './Text';

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * Number that counts from its previous value (0 on mount) to `value`.
 * JS-driven (requestAnimationFrame) — fine for a handful of numbers on screen.
 * Respects the system "reduce motion" setting.
 */
export function AnimatedNumber({ value, duration = 900, format = (n) => String(Math.round(n)), ...text }: { value: number; duration?: number; format?: (n: number) => string } & TextProps) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    let raf = 0;
    let cancelled = false;
    const start = from.current;
    const t0 = Date.now();
    void AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (cancelled) return;
        if (reduce || duration <= 0 || start === value) {
          from.current = value;
          setShown(value);
          return;
        }
        const step = () => {
          const t = Math.min(1, (Date.now() - t0) / duration);
          const v = start + (value - start) * easeOut(t);
          from.current = v;
          setShown(v);
          if (t < 1 && !cancelled) raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
      });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [value, duration]);
  return (
    <Text tabular {...text}>
      {format(shown)}
    </Text>
  );
}
