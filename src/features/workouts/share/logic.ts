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
/** Longer than anything encodeShared can make from a normal exercise; stops junk links early. */
const MAX_CODE_CHARS = 100_000;

/** Text → base64url of its UTF-8 bytes (safe in a link and in chat apps). */
function toCode(text: string): string {
  const bytes = encodeURIComponent(text).replace(/%([0-9A-F]{2})/g, (_, h: string) => String.fromCharCode(parseInt(h, 16)));
  return btoa(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromCode(code: string): string {
  const bytes = atob(code.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(code.length / 4) * 4, '='));
  return decodeURIComponent(Array.from(bytes, (ch) => `%${ch.charCodeAt(0).toString(16).padStart(2, '0')}`).join(''));
}

export function encodeShared(e: Exercise): string {
  if (!e.custom) return toCode(JSON.stringify({ v: 1, id: e.id }));
  return toCode(JSON.stringify({ v: 1, n: e.name, e: e.equipment, p: e.primaryMuscles, s: e.secondaryMuscles, i: e.instructions, t: e.tracking }));
}

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const muscles = (v: unknown) => [...new Set(strings(v))].filter((m) => MUSCLES.includes(m));

/** Reads a link's code. Links come from other people: anything unknown is dropped, null = not an exercise. */
export function decodeShared(code: string | null | undefined): SharedExercise | null {
  if (!code || code.length > MAX_CODE_CHARS) return null;
  let o: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(fromCode(code));
    if (!parsed || typeof parsed !== 'object') return null;
    o = parsed as Record<string, unknown>;
  } catch {
    return null;
  }
  if (o.v !== 1) return null;
  if (typeof o.id === 'string') return { kind: 'builtin', id: o.id };
  const name = typeof o.n === 'string' ? o.n.replace(/\s+/g, ' ').trim().slice(0, MAX_NAME) : '';
  if (!name) return null;
  const primaryMuscles = muscles(o.p);
  return {
    kind: 'custom',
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

/** https link anyone can open (no account needed to look at it). */
export const shareLink = (origin: string, code: string) => `${origin}${SHARED_PATH}#${code}`;
/** Same exercise, opened by the installed Android app. */
export const appLink = (code: string) => `kubat://${SHARED_PATH.slice(1)}?d=${code}`;
