/**
 * Sharing one exercise (pure, tested). The link carries the whole exercise after
 * the "#", so nothing is stored on a server and the site never receives it.
 * Built-in exercises travel as their id (shown in the reader's own language),
 * custom ones as name, equipment, muscles, steps and how sets are logged.
 * Never workout data, notes or anything about the person sharing.
 */
import { EQUIPMENT, MUSCLES } from '../data/taxonomy';
import { asTracking } from '../logic/tracking';
import type { Exercise, Tracking } from '../types';
import { fromCode, toCode } from './code';

export type CustomShare = {
  name: string;
  equipment: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  instructions: string[];
  tracking: Tracking;
};
export type SharedExercise = { kind: 'builtin'; id: string } | ({ kind: 'custom' } & CustomShare);

export const SHARED_PATH = '/shared-exercise';
export const MAX_NAME = 100;
export const MAX_STEPS = 40;
export const MAX_STEP_CHARS = 1000;
/** A custom exercise as it travels in a link. */
export const customFields = (e: CustomShare) => ({ n: e.name, e: e.equipment, p: e.primaryMuscles, s: e.secondaryMuscles, i: e.instructions, t: e.tracking });

export function encodeShared(e: Exercise): string {
  return toCode(e.custom ? { v: 1, ...customFields(e) } : { v: 1, id: e.id });
}

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const muscles = (v: unknown) => [...new Set(strings(v))].filter((m) => MUSCLES.includes(m));
export const cleanName = (v: unknown) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, MAX_NAME) : '');

/** Reads customFields back; unknown values are dropped, null = no name. */
export function readCustom(o: Record<string, unknown>): CustomShare | null {
  const name = cleanName(o.n);
  if (!name) return null;
  const primaryMuscles = muscles(o.p);
  return {
    name,
    equipment: typeof o.e === 'string' && EQUIPMENT.includes(o.e) ? o.e : 'other',
    primaryMuscles,
    secondaryMuscles: muscles(o.s).filter((m) => !primaryMuscles.includes(m)),
    instructions: strings(o.i)
      .map((s) => s.trim().slice(0, MAX_STEP_CHARS))
      .filter(Boolean)
      .slice(0, MAX_STEPS),
    tracking: asTracking(typeof o.t === 'string' ? o.t : undefined),
  };
}

/** Reads a link's code. Links come from other people: anything unknown is dropped, null = not an exercise. */
export function decodeShared(code: string | null | undefined): SharedExercise | null {
  const o = fromCode(code);
  if (o?.v !== 1) return null;
  if (typeof o.id === 'string') return { kind: 'builtin', id: o.id };
  const custom = readCustom(o);
  return custom && { kind: 'custom', ...custom };
}

/** https link anyone can open (no account needed to look at it). */
export const shareLink = (origin: string, code: string, path = SHARED_PATH) => `${origin}${path}#${code}`;
/** The same link, opened by the installed Android app. */
export const appLink = (code: string, path = SHARED_PATH) => `kubat://${path.slice(1)}?d=${code}`;
