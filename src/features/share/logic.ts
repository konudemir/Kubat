/**
 * Share card (pure, tested): which stats can go on the card and how they read.
 * The card is drawn in SVG (ShareCardSvg) and shared as a PNG.
 */
import type { Recap } from '@/features/recap/logic';
import { rangeFor, type Range } from '@/features/askai/logic/range';
import { addDays, formatDurationShort, formatShortDate, fromDay } from '@/lib/dates';
import { t, tk, tp } from '@/lib/i18n';
import { formatWater, groupNumber, trimNumber, weightToDisplay, type WaterUnit, type WeightUnit } from '@/lib/units';
import type { ColorTokens } from '@/theme';

export type ShareKind = 'day' | 'week' | 'month' | 'year';
export const SHARE_KINDS: readonly ShareKind[] = ['day', 'week', 'month', 'year'];

export type StatKey =
  | 'workouts'
  | 'time'
  | 'volume'
  | 'prs'
  | 'topExercise'
  | 'loggedDays'
  | 'avgKcal'
  | 'avgProtein'
  | 'onTarget'
  | 'avgWater'
  | 'weightChange'
  | 'streak';

export const STAT_KEYS: readonly StatKey[] = ['workouts', 'time', 'volume', 'prs', 'topExercise', 'loggedDays', 'avgKcal', 'avgProtein', 'onTarget', 'avgWater', 'weightChange', 'streak'];
export const DEFAULT_STATS: readonly StatKey[] = ['workouts', 'volume', 'prs', 'avgKcal', 'avgProtein', 'weightChange'];
/** At most this many tiles fit on the card (2 columns × 4 rows). */
export const MAX_STATS = 8;

/** Tile titles, marked with tk (translated where shown). */
export const STAT_LABEL: Record<StatKey, string> = {
  workouts: tk('Workouts'),
  time: tk('Training time'),
  volume: tk('Volume lifted'),
  prs: tk('Personal records'),
  topExercise: tk('Top exercise'),
  loggedDays: tk('Days logged'),
  avgKcal: tk('Avg calories'),
  avgProtein: tk('Avg protein'),
  onTarget: tk('Days on target'),
  avgWater: tk('Avg water'),
  weightChange: tk('Weight change'),
  streak: tk('Food streak'),
};

export const STAT_TONE: Record<StatKey, keyof ColorTokens> = {
  workouts: 'workouts',
  time: 'workouts',
  volume: 'workouts',
  prs: 'workouts',
  topExercise: 'workouts',
  loggedDays: 'calories',
  avgKcal: 'calories',
  avgProtein: 'protein',
  onTarget: 'calories',
  avgWater: 'water',
  weightChange: 'text',
  streak: 'warning',
};

export function sharePeriod(kind: ShareKind, end: string): Range {
  return kind === 'year' ? { start: addDays(end, -364), end } : rangeFor(kind, end);
}

/** Step the end day by one period (dir −1 = earlier). */
export const shiftEnd = (kind: ShareKind, end: string, dir: 1 | -1) => addDays(end, dir * (kind === 'day' ? 1 : kind === 'week' ? 7 : kind === 'month' ? 30 : 365));

export function periodLabel(kind: ShareKind, r: Range): string {
  const d = (day: string) => formatShortDate(fromDay(day));
  const span = r.start === r.end ? d(r.start) : `${d(r.start)} – ${d(r.end)}`;
  const name = { day: t('My day'), week: t('My week'), month: t('My month'), year: t('My year') }[kind];
  return `${name} · ${span}`;
}

/** Toggle a stat; keeps the canonical order and at most MAX_STATS. */
export function toggleStat(list: readonly StatKey[], key: StatKey): StatKey[] {
  if (list.includes(key)) return list.filter((k) => k !== key);
  if (list.length >= MAX_STATS) return [...list];
  return STAT_KEYS.filter((k) => k === key || list.includes(k));
}

export function parseStats(param: string | undefined): StatKey[] {
  const keys = (param ?? '').split(',').filter((k): k is StatKey => (STAT_KEYS as readonly string[]).includes(k));
  return keys.length ? STAT_KEYS.filter((k) => keys.includes(k)).slice(0, MAX_STATS) : [...DEFAULT_STATS];
}

export type StatTile = { key: StatKey; label: string; value: string; tone: keyof ColorTokens };

export type StatContext = {
  recap: Recap;
  streak: number;
  units: { weight: WeightUnit; water: WaterUnit };
  exerciseName: (id: string) => string;
};

/** The text of one tile ("12", "8 h 30 min", "−1.2 kg"); "–" when there's nothing for the period. */
export function statValue(key: StatKey, c: StatContext): string {
  const r = c.recap;
  switch (key) {
    case 'workouts':
      return String(r.workouts);
    case 'time':
      return r.trainingSec ? formatDurationShort(r.trainingSec) : '–';
    case 'volume':
      return r.volumeKg ? `${groupNumber(Math.round(weightToDisplay(r.volumeKg, c.units.weight)))} ${c.units.weight}` : '–';
    case 'prs':
      return String(r.prs);
    case 'topExercise':
      return r.topExercise ? c.exerciseName(r.topExercise.id) : '–';
    case 'loggedDays':
      return tp(r.loggedDays, '{n} day', '{n} days', { n: r.loggedDays });
    case 'avgKcal':
      return r.loggedDays ? `${groupNumber(r.avgKcal)} kcal` : '–';
    case 'avgProtein':
      return r.loggedDays ? `${r.avgProtein} g` : '–';
    case 'onTarget':
      return r.loggedDays ? `${r.daysOnTarget}/${r.loggedDays}` : '–';
    case 'avgWater':
      return r.avgWaterMl ? formatWater(r.avgWaterMl, c.units.water) : '–';
    case 'weightChange': {
      if (r.weightChange === null) return '–';
      const v = weightToDisplay(r.weightChange, c.units.weight);
      return `${v > 0 ? '+' : v < 0 ? '−' : '±'}${trimNumber(Math.abs(v), 1)} ${c.units.weight}`;
    }
    case 'streak':
      return tp(c.streak, '{n} day', '{n} days', { n: c.streak });
  }
}

export function statTiles(keys: readonly StatKey[], c: StatContext): StatTile[] {
  return keys.map((key) => ({ key, label: t(STAT_LABEL[key]), value: statValue(key, c), tone: STAT_TONE[key] }));
}
