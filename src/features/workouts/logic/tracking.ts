/**
 * Set tracking types (pure, tested): which columns a set has, how timed and
 * cardio values are typed and shown, and how sets are scored for PRs.
 */
import { distanceFromDisplay, distanceToDisplay, formatDistance, trimNumber, weightToDisplay, type DistanceUnit, type WeightUnit } from '@/lib/units';
import type { SetType, TemplateSet, Tracking } from '../types';
import { estimate1RM } from './strength';
import { currentLang, t, tk } from '@/lib/i18n';

/** One-letter set-type tag ('' for normal sets): W/D/F, Turkish I/D/T. */
export function setTypeTag(type: SetType | string | null | undefined): string {
  const tags = currentLang() === 'tr' ? { warmup: 'I', drop: 'A', failure: 'T' } : { warmup: 'W', drop: 'D', failure: 'F' };
  return type === 'warmup' || type === 'drop' || type === 'failure' ? tags[type] : '';
}

/** Names of the set types (translate with t()). */
export const SET_TYPE_NAME: Record<SetType, string> = { normal: tk('Normal'), warmup: tk('Warm-up'), drop: tk('Drop set'), failure: tk('To failure') };

export const TRACKINGS: { value: Tracking; label: string; hint: string }[] = [
  { value: 'weight_reps', get label() { return t('Weight × reps'); }, get hint() { return t('Barbell, dumbbell, machine, cable'); } },
  { value: 'bodyweight', get label() { return t('Bodyweight reps'); }, get hint() { return t('Pull-ups, dips, push-ups (+ optional added weight)'); } },
  { value: 'duration', get label() { return t('Time'); }, get hint() { return t('Plank, dead hang, wall sit'); } },
  { value: 'cardio', get label() { return t('Distance + time'); }, get hint() { return t('Treadmill, bike, rower, walking'); } },
];

export const asTracking = (tv: string | null | undefined): Tracking =>
  tv === 'bodyweight' || tv === 'duration' || tv === 'cardio' ? tv : 'weight_reps';

/** Left column (weight / added weight / distance / none) and right column (reps / time). */
export function columnsFor(tv: Tracking): { left: 'weight' | 'added' | 'distance' | null; right: 'reps' | 'time' } {
  switch (tv) {
    case 'bodyweight':
      return { left: 'added', right: 'reps' };
    case 'duration':
      return { left: null, right: 'time' };
    case 'cardio':
      return { left: 'distance', right: 'time' };
    default:
      return { left: 'weight', right: 'reps' };
  }
}

/** Plain numbers in a time cell mean seconds for holds and minutes for cardio. */
export const timeInputUnit = (tv: Tracking): 'sec' | 'min' => (tv === 'cardio' ? 'min' : 'sec');

/** "1:30", "45", "1:02:03" or a plain number in `plain` units → seconds (null when empty/invalid). */
export function parseDuration(text: string, plain: 'sec' | 'min'): number | null {
  const s = text.trim().replace(',', '.');
  if (!s) return null;
  if (s.includes(':')) {
    const parts = s.split(':').map((p) => Number(p));
    if (parts.some((n) => !Number.isFinite(n) || n < 0) || parts.length > 3) return null;
    return Math.round(parts.reduce((acc, n) => acc * 60 + n, 0));
  }
  const n = Number(s);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(plain === 'min' ? n * 60 : n);
}

/** 90 → "1:30", 3723 → "1:02:03", 45 → "0:45". */
export function formatClock(sec: number | null | undefined): string {
  if (sec === null || sec === undefined || !Number.isFinite(sec)) return '';
  const tv = Math.max(0, Math.round(sec));
  const h = Math.floor(tv / 3600);
  const m = Math.floor((tv % 3600) / 60);
  const s = tv % 60;
  const ss = String(s).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

/** Raw text for editing a time cell (plain number in the cell's unit). */
export function durationEditText(sec: number | null | undefined, plain: 'sec' | 'min'): string {
  if (sec === null || sec === undefined) return '';
  return plain === 'min' ? trimNumber(sec / 60, 2) : String(Math.round(sec));
}

export type SetValues = { weight_kg: number | null; reps: number | null; duration_seconds?: number | null; distance_m?: number | null; set_type?: SetType | string | null };

/** "60 kg × 8", "BW × 12", "BW +10 kg × 8", "1:30", "5.00 km · 30:00". */
export function setLabel(tv: Tracking, s: SetValues, w: WeightUnit, d: DistanceUnit): string {
  const kg = (v: number) => `${trimNumber(weightToDisplay(v, w), 1)} ${w}`;
  switch (tv) {
    case 'bodyweight':
      return `${t('BW')}${s.weight_kg ? ` +${kg(s.weight_kg)}` : ''} × ${s.reps ?? 0}`;
    case 'duration':
      return formatClock(s.duration_seconds ?? 0) || '0:00';
    case 'cardio': {
      const parts: string[] = [];
      if (s.distance_m) parts.push(formatDistance(s.distance_m, d));
      if (s.duration_seconds) parts.push(formatClock(s.duration_seconds));
      return parts.join(' · ') || '—';
    }
    default:
      return `${kg(s.weight_kg ?? 0)} × ${s.reps ?? 0}`;
  }
}

/** Distance cell text ↔ meters. */
export const distanceText = (m: number | null | undefined, d: DistanceUnit) => (m === null || m === undefined ? '' : trimNumber(distanceToDisplay(m, d), 2));
export const distanceFromText = (n: number, d: DistanceUnit) => distanceFromDisplay(n, d);

/**
 * PR score of a set: e1RM for weighted lifts, reps for bodyweight (added
 * weight counts as extra reps: +1 rep per 2.5 kg), seconds for holds, meters
 * for cardio (seconds when no distance). 0 = not a scoring set.
 */
export function setScore(tv: Tracking, s: SetValues): number {
  if (s.set_type === 'warmup') return 0;
  switch (tv) {
    case 'bodyweight':
      return (s.reps ?? 0) > 0 ? (s.reps ?? 0) + Math.max(0, s.weight_kg ?? 0) / 2.5 : 0;
    case 'duration':
      return Math.max(0, s.duration_seconds ?? 0);
    case 'cardio':
      return Math.max(0, s.distance_m ?? 0) || Math.max(0, s.duration_seconds ?? 0) / 1000;
    default:
      return estimate1RM(s.weight_kg ?? 0, s.reps ?? 0);
  }
}

/** Best historic score (null without history). */
export function bestScore(tv: Tracking, history: readonly SetValues[]): number | null {
  let best = 0;
  for (const s of history) best = Math.max(best, setScore(tv, s));
  return best > 0 ? best : null;
}

/** Index of the set that beats the historic best (the best one if several), or -1. No PR on a first session. */
export function prIndexFor(tv: Tracking, current: readonly SetValues[], historic: number | null): number {
  if (historic === null || historic <= 0) return -1;
  let idx = -1;
  let best = historic;
  current.forEach((s, i) => {
    const v = setScore(tv, s);
    if (v > best + 1e-9) {
      best = v;
      idx = i;
    }
  });
  return idx;
}

/** Can this set be ticked as done without typing anything? (has the values its columns need) */
export function setHasValues(tv: Tracking, s: { weightKg: number | null; reps: number | null; durationSec?: number | null; distanceM?: number | null }): boolean {
  switch (tv) {
    case 'bodyweight':
      return (s.reps ?? 0) > 0;
    case 'duration':
      return (s.durationSec ?? 0) > 0;
    case 'cardio':
      return (s.durationSec ?? 0) > 0 || (s.distanceM ?? 0) > 0;
    default:
      return (s.reps ?? 0) > 0;
  }
}

/** Starting sets for a new template exercise: 3 × 8, 3 × 10 bodyweight, 3 × 30 s holds, one 20-min cardio block. */
export function defaultTemplateSets(tv: Tracking): TemplateSet[] {
  switch (tv) {
    case 'bodyweight':
      return [0, 1, 2].map(() => ({ reps: 10, weight_kg: null }));
    case 'duration':
      return [0, 1, 2].map(() => ({ reps: null, weight_kg: null, duration_seconds: 30 }));
    case 'cardio':
      return [{ reps: null, weight_kg: null, duration_seconds: 1200, distance_m: null }];
    default:
      return [0, 1, 2].map(() => ({ reps: 8, weight_kg: null }));
  }
}
