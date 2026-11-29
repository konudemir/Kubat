/** Display names for the calculator (language-aware, never at module load). */
import { t } from '@/lib/i18n';
import { CUSTOM_ACTIVITY, findActivity, type Intensity } from './logic/catalog';
import type { Entry } from './logic/calc';

export function intensityLabel(i: Intensity): string {
  return i === 'light' ? t('Light') : i === 'moderate' ? t('Moderate') : t('Vigorous');
}

/** Talk test: an easy way to tell how hard something was. */
export function intensityHint(i: Intensity): string {
  return i === 'light' ? t('Easy: you could sing') : i === 'moderate' ? t('Breathing harder: you can still talk') : t('Hard: only a few words at a time');
}

export function entryName(e: Entry): string {
  if (e.workoutName) return e.workoutName;
  if (e.customName?.trim()) return e.customName.trim();
  return t((findActivity(e.activityId) ?? CUSTOM_ACTIVITY).name);
}
