import { useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';

import { FONT_FAMILY, useFontsReady } from '@/theme/fonts';

export function useWidth(initial = 300) {
  const [w, setW] = useState(initial);
  return { w, onLayout: (e: LayoutChangeEvent) => setW(Math.max(100, e.nativeEvent.layout.width)) };
}


/** Inter for SVG labels once loaded. */
export function useSvgFont(): string | undefined {
  return useFontsReady((s) => s.ready) ? FONT_FAMILY.medium : undefined;
}
