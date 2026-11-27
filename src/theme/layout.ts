/**
 * Phone vs. wide (desktop web) layout. Android phones are always narrow; the web app
 * switches to the sidebar + centered content once the window is at least `layout.wideMinWidth`.
 */
import { useWindowDimensions, type ViewStyle } from 'react-native';

import { layout } from './tokens';

/** Pure: is a window this wide (dp / CSS px) a "wide" (sidebar) layout? */
export function isWideWidth(width: number): boolean {
  return width >= layout.wideMinWidth;
}

/** True when the window is wide enough for the desktop layout (re-renders on resize). */
export function useWide(): boolean {
  return isWideWidth(useWindowDimensions().width);
}

/** Centers a content column at the max width on wide windows (no-op on phones). */
export function centeredColumn(wide: boolean, maxWidth: number = layout.contentMaxWidth): ViewStyle | undefined {
  return wide ? { width: '100%', maxWidth, alignSelf: 'center' } : undefined;
}
