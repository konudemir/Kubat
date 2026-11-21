import { CalorieHero } from '@/features/today/components/CalorieHero';
import type { DietTargets } from '@/lib/settings';
import type { Macros } from '../types';

/** Diet day summary = the same calorie card as Today (one design for one number). */
export function DaySummary({ total, targets }: { total: Macros; targets: DietTargets }) {
  return <CalorieHero total={total} targets={targets} />;
}
