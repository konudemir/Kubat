import { useEffect, useState } from 'react';

/**
 * The pull-to-refresh spinner only answers a pull. Background refetches (after
 * every sync, on opening a screen) stay silent instead of flashing it.
 */
export function usePullRefresh(onRefresh: (() => void) | undefined, refreshing: boolean) {
  const [pulled, setPulled] = useState(false);
  const [seen, setSeen] = useState(false);
  if (pulled && refreshing && !seen) setSeen(true);
  if (pulled && seen && !refreshing) {
    setPulled(false);
    setSeen(false);
  }
  // A refresh that never reports back must not spin forever.
  useEffect(() => {
    if (!pulled || seen) return;
    const tv = setTimeout(() => setPulled(false), 1500);
    return () => clearTimeout(tv);
  }, [pulled, seen]);
  return {
    refreshing: pulled,
    onRefresh: () => {
      setPulled(true);
      onRefresh?.();
    },
  };
}
