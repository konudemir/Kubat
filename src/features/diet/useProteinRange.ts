import { useMemo } from 'react';

import { useSettings } from '@/lib/settings';
import { useWeighIns } from './api/queries';
import { dailyWeights } from './logic/weight';
import { proteinRange, type ProteinRange } from './logic/proteinRange';

/** The user's protein range from the latest weigh-in, height and goal (null without a weight). */
export function useProteinRange(): ProteinRange | null {
  const body = useSettings((s) => s.body);
  const weigh = useWeighIns();
  return useMemo(() => {
    const d = dailyWeights(weigh.data ?? []);
    const kg = d.length ? d[d.length - 1].weight_kg : null;
    return proteinRange(kg, body.heightCm, body.goal);
  }, [weigh.data, body.heightCm, body.goal]);
}
