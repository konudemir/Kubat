import { useMemo } from 'react';

import { useWeighIns } from '@/features/diet/api/queries';
import { dailyWeights } from '@/features/diet/logic/weight';
import { planFromBody, type Plan } from '@/features/onboarding/logic/plan';
import { useSettings } from '@/lib/settings';

/** Recommended targets from the saved setup answers + latest weigh-in (null if setup is incomplete). */
export function useRecommendedPlan(): Plan | null {
  const body = useSettings((s) => s.body);
  const weigh = useWeighIns();
  return useMemo(() => {
    const d = dailyWeights(weigh.data ?? []);
    return planFromBody(body, d.length ? d[d.length - 1].weight_kg : null);
  }, [body, weigh.data]);
}
