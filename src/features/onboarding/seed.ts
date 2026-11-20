import { displayName } from '@/features/today/logic/today';
import { useSession } from '@/lib/session';
import { useSettings } from '@/lib/settings';
import { useOnboarding, type OnboardingDraft } from './state';

/**
 * Seed the onboarding draft from what we know (settings, profile answers,
 * latest weigh-in). Keeps an in-progress draft for the same user unless `force`.
 */
export function seedOnboarding(latestWeightKg: number | null, force = false) {
  const userId = useSession.getState().session?.user.id ?? null;
  const cur = useOnboarding.getState();
  if (!force && cur.userId === userId && userId) return;
  const s = useSettings.getState();
  const b = s.body;
  const sex = b.sex;
  const draft: OnboardingDraft = {
    userId,
    step: 'welcome',
    name: s.name || displayName(null, useSession.getState().session?.user.email),
    goal: b.goal,
    sex,
    birthYear: b.birthYear ?? 1995,
    heightCm: b.heightCm ?? (sex === 'female' ? 165 : 177),
    weightKg: latestWeightKg ?? (sex === 'female' ? 63 : 78),
    goalWeightKg: b.goalWeightKg,
    pace: b.pace ?? 'steady',
    activity: b.activity,
  };
  useOnboarding.getState().seed(draft);
}

/** Default goal weight for a direction when none was picked yet. */
export function defaultGoalWeight(goal: 'lose' | 'gain', weightKg: number): number {
  const v = goal === 'lose' ? weightKg * 0.92 : weightKg * 1.05;
  return Math.round(v * 2) / 2;
}
