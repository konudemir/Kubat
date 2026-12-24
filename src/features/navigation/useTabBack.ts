import { usePathname } from 'expo-router';
import { useEffect, useRef } from 'react';
import { BackHandler, Platform } from 'react-native';

import { t } from '@/lib/i18n';
import { toast } from '@/lib/toast';
import { backAction } from './back';
import { router } from '@/lib/nav';

/**
 * Android back on the tabs: another tab → Today; Today → "Press back again to
 * exit", a second press within 2 s closes the app. Pushed screens and open
 * sheets keep their own back handling (sheets register later, so they run first).
 */
export function useTabBack() {
  const pathname = usePathname();
  const lastBack = useRef<number | null>(null);
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      const now = Date.now();
      const action = backAction(pathname, lastBack.current, now);
      if (action === 'pass') return false;
      if (action === 'go-today') {
        router.navigate('/today');
        return true;
      }
      if (action === 'warn') {
        lastBack.current = now;
        toast.info(t('Press back again to exit'));
        return true;
      }
      BackHandler.exitApp();
      return true;
    });
    return () => sub.remove();
  }, [pathname]);
}
