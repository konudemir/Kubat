/**
 * Set tracking types (pure, tested): which columns a set has, how timed and
 * cardio values are typed and shown, and how sets are scored for PRs.
 */
import { distanceFromDisplay, distanceToDisplay, trimNumber, weightToDisplay, type DistanceUnit, type WeightUnit } from '@/lib/units';
import type { SetType, TemplateSet, Tracking } from '../types';
import { estimate1RM } from './strength';

export const TRACKINGS: { value: Tracking; label: string; hint: string }[] = [
  { value: 'weight_reps', label: 'Weight × reps', hint: 'Barbell, dumbbell, machine, cable' },
  { value: 'bodyweight', label: 'Bodyweight reps', hint: 'Pull-ups, dips, push-ups (+ optional added weight)' },
  { value: 'duration', label: 'Time', hint: 'Plank, dead hang, wall sit' },
  { value: 'cardio', label: 'Distance + time', hint: 'Treadmill, bike, rower, walking' },
];

export const asTracking = (t: string | null | undefined): Tracking =>
  t === 'bodyweight' || t === 'duration' || t === 'cardio' ? t : 'weight_reps';

/** Left column (weight / added weight / distance / none) and right column (reps / time). */
export function columnsFor(t: Tracking): { left: 'weight' | 'added' | 'distance' | null; right: 'reps' | 'time' } {
  switch (t) {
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
export const timeInputUnit = (t: Tracking): 'sec' | 'min' => (t === 'cardio' ? 'min' : 'sec');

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
  const t = Math.max(0, Math.round(sec));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = t % 60;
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
export function setLabel(t: Tracking, s: SetValues, w: WeightUnit, d: DistanceUnit): string {
  const kg = (v: number) => `${trimNumber(weightToDisplay(v, w), 1)} ${w}`;
  switch (t) {
    case 'bodyweight':
      return `BW${s.weight_kg ? ` +${kg(s.weight_kg)}` : ''} × ${s.reps ?? 0}`;
    case 'duration':
      return formatClock(s.duration_seconds ?? 0) || '0:00';
    case 'cardio': {
      const parts: string[] = [];
      if (s.distance_m) parts.push(`${distanceToDisplay(s.distance_m, d).toFixed(2)} ${d}`);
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
export function setScore(t: Tracking, s: SetValues): number {
  if (s.set_type === 'warmup') return 0;
  switch (t) {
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
export function bestScore(t: Tracking, history: readonly SetValues[]): number | null {
  let best = 0;
  for (const s of history) best = Math.max(best, setScore(t, s));
  return best > 0 ? best : null;
}

/** Index of the set that beats the historic best (the best one if several), or -1. No PR on a first session. */
export function prIndexFor(t: Tracking, current: readonly SetValues[], historic: number | null): number {
  if (historic === null || historic <= 0) return -1;
  let idx = -1;
  let best = historic;
  current.forEach((s, i) => {
    const v = setScore(t, s);
    if (v > best + 1e-9) {
      best = v;
      idx = i;
    }
  });
  return idx;
}

/** Can this set be ticked as done without typing anything? (has the values its columns need) */
export function setHasValues(t: Tracking, s: { weightKg: number | null; reps: number | null; durationSec?: number | null; distanceM?: number | null }): boolean {
  switch (t) {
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
export function defaultTemplateSets(t: Tracking): TemplateSet[] {
  switch (t) {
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
