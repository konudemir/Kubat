import { useMemo } from 'react';

import { useEntryItems } from '@/features/diet/api/queries';
import { today } from '@/lib/dates';
import { foodLoggedDays } from './logic/today';

/** Days (>= from) with food logged (calories > 0). Water / weigh-ins / workouts alone don't count. */
export function useLoggedDays(from: string): { days: Set<string>; loading: boolean } {
  const tv = today();
  const items = useEntryItems(from, tv);
  const days = useMemo(() => foodLoggedDays(items.data ?? []), [items.data]);
  return { days, loading: items.isLoading };
}
