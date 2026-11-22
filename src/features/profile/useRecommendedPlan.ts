import { useMemo } from 'react';

import { useWeighIns } from '@/features/diet/api/queries';
import { dailyWeights } from '@/features/diet/logic/weight';
import { planFromBody, type Plan } from '@/features/onboarding/logic/plan';
import { useMaintenance } from '@/features/tdee/useMaintenance';
import { useSettings } from '@/lib/settings';

/**
 * Recommended targets from the saved setup answers + latest weigh-in (null if
 * setup is incomplete). Once the adaptive maintenance estimate exists
 * (14+ valid days), it replaces the formula's TDEE.
 */
export function useRecommendedPlan(): Plan | null {
  const body = useSettings((s) => s.body);
  const weigh = useWeighIns();
  const { maintenance } = useMaintenance();
  const adaptive = maintenance?.kind === 'adaptive' ? maintenance.kcal : null;
  return useMemo(() => {
    const d = dailyWeights(weigh.data ?? []);
    return planFromBody(body, d.length ? d[d.length - 1].weight_kg : null, new Date(), adaptive);
  }, [body, weigh.data, adaptive]);
}
