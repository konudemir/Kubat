import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useSettings } from '@/lib/settings';
import { useFocused } from '@/lib/useFocused';
import { dayWindow, measuredSteps, REFRESH_MS } from './logic';
import { readSteps, STEPS_SUPPORTED } from './source';
import { useStepCounts } from './store';

async function refresh(day: string) {
  const window = dayWindow(day, new Date());
  if (!window) return;
  try {
    const n = await readSteps(window);
    // disconnected or signed out while reading
    if (!useSettings.getState().healthSteps) return;
    const s = useStepCounts.getState();
    if (s.byDay[day] !== n || s.problem) useStepCounts.setState({ byDay: { ...s.byDay, [day]: n }, problem: false });
  } catch {
    // permission taken back or Health Connect missing: use the usual steps, not an old count
    if (!useStepCounts.getState().problem) useStepCounts.setState({ byDay: {}, problem: true });
  }
}

/** Real steps of `day`, or null when there are none to use. Today's count is read again while its screen is open. */
export function useMeasuredSteps(day: string, today: string, enabled: boolean): number | null {
  const on = useSettings((s) => s.healthSteps) && STEPS_SUPPORTED;
  const fix = useSettings((s) => s.stepsFix);
  const active = on && enabled;
  const focused = useFocused(active);
  const count = useStepCounts((s) => s.byDay[day]);
  const live = day === today;
  useEffect(() => {
    if (!active || !focused) return;
    void refresh(day);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') void refresh(day);
    });
    const timer = live
      ? setInterval(() => {
          if (AppState.currentState === 'active') void refresh(day);
        }, REFRESH_MS)
      : null;
    return () => {
      sub.remove();
      if (timer) clearInterval(timer);
    };
  }, [active, focused, day, live]);
  return on ? measuredSteps(count, day, fix) : null;
}
