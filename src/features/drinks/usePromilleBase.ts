/** Weight + sex for the promille estimate: profile answers and the latest weigh-in (read-only). */
import { useMemo } from 'react';

import { useWeighIns } from '@/features/diet/api/queries';
import { dailyWeights } from '@/features/diet/logic/weight';
import { useSettings } from '@/lib/settings';
import type { Sex } from './logic/promille';

export function usePromilleBase(): { weightKg: number | null; sex: Sex } {
  const sex = useSettings((s) => s.body.sex);
  const weigh = useWeighIns();
  return useMemo(() => {
    const daily = dailyWeights((weigh.data ?? []).map((w) => ({ ...w, weight_kg: Number(w.weight_kg) })));
    return { weightKg: daily.length ? daily[daily.length - 1].weight_kg : null, sex: sex === 'male' || sex === 'female' ? sex : null };
  }, [sex, weigh.data]);
}
