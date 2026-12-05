/** How a day's goal ring is drawn (pure, tested). */
import type { RingSpec } from '@/components/DayRing';
import type { ColorTokens } from '@/theme';
import { arcOpacity, type Arc, type DayRing } from './ring';

const dietArc = (a: Arc, color: keyof ColorTokens) => (a ? { color, hit: a.hit, opacity: arcOpacity(a) } : null);

/**
 * Ring drawing spec for a day: bottom-left = calories, bottom-right = protein, top = workout.
 * With `split` (Goals → Track core workouts separately) the top third is a normal workout (left 2/9)
 * + a core workout (right 1/9); without it the whole top third lights up for any workout.
 */
export function ringSpec(r: DayRing | undefined, show: boolean, split = false): RingSpec | null {
  if (!show) return null;
  const on = { color: 'workouts', hit: true, opacity: 1 } as const;
  return {
    split,
    top: (split ? r?.workout : r?.workout || r?.core) ? on : null,
    core: split && r?.core ? on : null,
    left: dietArc(r?.calories ?? null, 'calories'),
    right: dietArc(r?.protein ?? null, 'protein'),
  };
}
