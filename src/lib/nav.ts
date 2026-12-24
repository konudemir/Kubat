import { router as expo, useNavigationContainerRef } from 'expo-router';
import { useEffect } from 'react';

import { navGuard } from './navGuard';

/**
 * The app's router: same calls as expo-router's, but a second push / back while
 * the first is still on its way is ignored (navGuard.ts). ALWAYS import
 * `router` from here, never from 'expo-router' (a test checks it).
 * `replace` and `navigate` (tabs, gates, redirects) always go through: doing
 * them twice lands on the same screen.
 */
export const router = {
  push(...a: Parameters<typeof expo.push>) {
    if (navGuard.busy()) return;
    navGuard.begin();
    expo.push(...a);
  },
  back() {
    if (navGuard.busy()) return;
    if (expo.canGoBack()) navGuard.begin();
    expo.back();
  },
  dismiss(count?: number) {
    if (navGuard.busy()) return;
    navGuard.begin();
    expo.dismiss(count);
  },
  dismissTo(...a: Parameters<typeof expo.dismissTo>) {
    if (navGuard.busy()) return;
    navGuard.begin();
    expo.dismissTo(...a);
  },
  replace: (...a: Parameters<typeof expo.replace>) => expo.replace(...a),
  navigate: (...a: Parameters<typeof expo.navigate>) => expo.navigate(...a),
  setParams: (...a: Parameters<typeof expo.setParams>) => expo.setParams(...a),
  canDismiss: () => expo.canDismiss(),
  canGoBack: () => expo.canGoBack(),
};

/** Root layout: tells the guard when a screen change has landed. */
export function useNavGuard() {
  const nav = useNavigationContainerRef();
  useEffect(() => nav.addListener('state', () => navGuard.committed()), [nav]);
}
