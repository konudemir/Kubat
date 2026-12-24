import { useEffect, useState } from 'react';

import { motion } from '@/theme/tokens';

/**
 * false while the screen slides in, true right after. Heavy parts below the
 * fold wait for it, so a tap answers at once and the slide stays smooth.
 */
export function useSettled(ms: number = motion.base + 30): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const tv = setTimeout(() => setReady(true), ms);
    return () => clearTimeout(tv);
  }, [ms]);
  return ready;
}
