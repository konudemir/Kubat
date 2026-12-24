import { cmp } from '@/lib/order';

/** Fasting timer math (pure, tested). */

export const FAST_PRESETS = [13, 16, 18, 20] as const;
export const DEFAULT_FAST_HOURS = 16;

export type FastLike = { started_at: string; ended_at: string | null; target_hours: number | string };

export type FastStatus = {
  elapsedSec: number;
  targetSec: number;
  /** 0–1+ share of the target */
  progress: number;
  reached: boolean;
  /** when the target is reached (ms epoch) */
  goalAt: number;
};

export function fastStatus(f: FastLike, now: number): FastStatus {
  const start = new Date(f.started_at).getTime();
  const end = f.ended_at ? new Date(f.ended_at).getTime() : now;
  const targetSec = Math.round(Number(f.target_hours) * 3600);
  const elapsedSec = Math.max(0, Math.floor((end - start) / 1000));
  return { elapsedSec, targetSec, progress: targetSec > 0 ? elapsedSec / targetSec : 0, reached: elapsedSec >= targetSec, goalAt: start + targetSec * 1000 };
}

/** The fast in progress (latest without an end), if any. */
export function activeFast<T extends FastLike>(list: readonly T[]): T | null {
  return [...list].filter((f) => !f.ended_at).sort((a, b) => cmp(b.started_at, a.started_at))[0] ?? null;
}

/** Finished fasts, newest first. */
export function finishedFasts<T extends FastLike>(list: readonly T[]): T[] {
  return list.filter((f) => !!f.ended_at).sort((a, b) => cmp(b.started_at, a.started_at));
}

/** "16:05:09" (hours can exceed 24). */
export function formatElapsed(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

/** Average length (hours, 1 dp) and how many reached their target, over the last `n` finished fasts. */
export function fastStats(list: readonly FastLike[], n = 7): { count: number; avgHours: number; reached: number } {
  const done = finishedFasts(list).slice(0, n);
  if (!done.length) return { count: 0, avgHours: 0, reached: 0 };
  const now = Date.now();
  const st = done.map((f) => fastStatus(f, now));
  return {
    count: done.length,
    avgHours: Math.round((st.reduce((s, x) => s + x.elapsedSec, 0) / done.length / 3600) * 10) / 10,
    reached: st.filter((x) => x.reached).length,
  };
}
