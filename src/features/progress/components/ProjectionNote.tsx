import { Text } from '@/components';
import { formatShortDate, fromDay } from '@/lib/dates';
import { t } from '@/lib/i18n';
import { trimNumber, weightToDisplay, type WeightUnit } from '@/lib/units';
import type { Projection } from '../logic/projection';

/** One line under the weight chart: when the goal weight is reached at the current pace. */
export function ProjectionNote({ projection: p, goalKg, unit }: { projection: Projection | null; goalKg: number | null; unit: WeightUnit }) {
  if (!p || !goalKg) return null;
  const w = (kg: number) => `${trimNumber(weightToDisplay(kg, unit), 1)} ${unit}`;
  const pace = (perWeek: number) => `${perWeek > 0 ? '+' : ''}${trimNumber(weightToDisplay(perWeek, unit), 2)} ${unit}`;
  const text =
    p.kind === 'not-enough'
      ? t('Log at least 4 weigh-ins over a week or more to see when you reach {goal}.', { goal: w(goalKg) })
      : p.kind === 'reached'
        ? t('You are at your goal weight of {goal}.', { goal: w(goalKg) })
        : p.kind === 'eta'
          ? t('At your pace of {pace} a week you reach {goal} around {date}.', { pace: pace(p.perWeek), goal: w(goalKg), date: formatShortDate(fromDay(p.date)) })
          : p.kind === 'away'
            ? t('Your trend ({pace} a week) is moving away from your goal of {goal}.', { pace: pace(p.perWeek), goal: w(goalKg) })
            : p.kind === 'flat'
              ? t('Your weight is holding steady; at this pace you won\'t reach {goal}.', { goal: w(goalKg) })
              : t('At your pace of {pace} a week, {goal} is more than two years away.', { pace: pace(p.perWeek), goal: w(goalKg) });
  return (
    <Text size="sm" color="textSecondary">
      {text}
    </Text>
  );
}
