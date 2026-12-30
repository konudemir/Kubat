import { useEffect } from 'react';

import { useRecommendedPlan } from '@/features/profile/useRecommendedPlan';
import { fitMacros } from '@/features/goals/macroPlan';
import { useSession } from '@/lib/session';
import { useSettings } from '@/lib/settings';
import { toast } from '@/lib/toast';
import { groupNumber } from '@/lib/units';
import { useToday } from '@/lib/useToday';
import { useMaintenance } from './useMaintenance';
import { t } from '@/lib/i18n';

/** Smaller differences are left alone (no daily churn). */
export const AUTO_TARGET_MIN_CHANGE = 25;

/**
 * OFF by default (owner, 2026-12-30: goals never change on their own). When turned on, goal targets follow the measured maintenance: once a day, when the adaptive
 * estimate exists and "Adjust automatically" is on (Goals), calories + macros
 * move to the recommendation (maintenance ± the goal's deficit/surplus).
 * Locked macros and the percent split are respected (goals/macroPlan.ts).
 * Editing a target by hand turns the automatic adjustment off.
 */
export function useAutoTargets() {
  const tv = useToday();
  const uid = useSession((s) => s.session?.user.id ?? null);
  const auto = useSettings((s) => s.autoTargets);
  const hydrated = useSettings((s) => s.hydratedForUser);
  const onboarded = useSettings((s) => s.onboardingDone);
  const { maintenance } = useMaintenance();
  const rec = useRecommendedPlan();
  const adaptive = maintenance?.kind === 'adaptive';

  useEffect(() => {
    if (!uid || hydrated !== uid || !onboarded || !auto || !adaptive || !rec) return;
    const s = useSettings.getState();
    if (s.autoTargetsDay === tv) return;
    const cur = s.targets;
    if (Math.abs(cur.calories - rec.calories) < AUTO_TARGET_MIN_CHANGE) {
      s.set({ autoTargetsDay: tv });
      return;
    }
    const plan = s.macroPlan;
    const targets =
      plan.locked.length || plan.split
        ? fitMacros(cur, rec.calories, plan)
        : { calories: rec.calories, protein_g: rec.protein_g, carbs_g: rec.carbs_g, fat_g: rec.fat_g };
    s.set({ targets, autoTargetsDay: tv });
    toast.info(t('Daily goal updated to {kcal} kcal from your measured maintenance', { kcal: groupNumber(rec.calories) }));
  }, [uid, hydrated, onboarded, auto, adaptive, rec, tv]);
}
