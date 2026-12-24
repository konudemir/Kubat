import { NavigationContext } from 'expo-router/build/react-navigation/core/index';
import { useContext, useEffect, useState } from 'react';

/**
 * Is the screen this component sits on the one being looked at? Animations use
 * it to stop while another screen covers them. Outside a screen: always true. `enabled = false` skips listening (still pictures).
 */
export function useFocused(enabled = true): boolean {
  const nav = useContext(NavigationContext);
  const [focused, setFocused] = useState(() => nav?.isFocused() ?? true);
  useEffect(() => {
    if (!nav || !enabled) return;
    const subs = [nav.addListener('focus', () => setFocused(true)), nav.addListener('blur', () => setFocused(false))];
    return () => subs.forEach((off) => off());
  }, [nav, enabled]);
  return focused;
}
