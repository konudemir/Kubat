import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { msUntilMidnight, today } from './dates';

/** Today's local date that updates at midnight and when the app returns to the foreground. */
export function useToday(): string {
  const [t, setT] = useState(today());
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      timer = setTimeout(() => {
        setT(today());
        schedule();
      }, msUntilMidnight());
    };
    schedule();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') setT(today());
    });
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, []);
  return t;
}
