import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { throttledStorage } from '@/lib/throttledStorage';
import { haversine, judgePoint, RUN_FILTER, WALK_FILTER, type TrackPoint } from '../logic/geo';

export type ActivityType = 'run' | 'walk';
export type RunStatus = 'idle' | 'running' | 'paused';

export type IncomingLocation = {
  timestamp: number;
  coords: { latitude: number; longitude: number; altitude: number | null; accuracy: number | null };
};

type RunState = {
  status: RunStatus;
  activity: ActivityType;
  startedAt: number | null;
  pausedAt: number | null;
  pausedTotalMs: number;
  seg: number;
  points: TrackPoint[];
  distance: number;
  rejected: number;
  lastNotificationAt: number;
  begin: (activity: ActivityType) => void;
  pause: () => void;
  resume: () => void;
  addLocations: (locs: IncomingLocation[]) => void;
  setActivity: (a: ActivityType) => void;
  markNotified: (tv: number) => void;
  reset: () => void;
};

const persistence = throttledStorage(3000);
export const flushRunState = persistence.flush;

const initial = {
  status: 'idle' as RunStatus,
  startedAt: null,
  pausedAt: null,
  pausedTotalMs: 0,
  seg: 0,
  points: [] as TrackPoint[],
  distance: 0,
  rejected: 0,
  lastNotificationAt: 0,
};

/**
 * In-progress run. Persisted (throttled to one write / 3 s) so a run
 * survives the app being killed; the background location task writes here.
 */
export const useRunStore = create<RunState>()(
  persist(
    (set, get) => ({
      ...initial,
      activity: 'run',
      begin: (activity) => set({ ...initial, activity, status: 'running', startedAt: Date.now() }),
      pause: () => (get().status === 'running' ? set({ status: 'paused', pausedAt: Date.now() }) : undefined),
      resume: () => {
        const s = get();
        if (s.status !== 'paused') return;
        set({ status: 'running', pausedAt: null, pausedTotalMs: s.pausedTotalMs + (Date.now() - (s.pausedAt ?? Date.now())), seg: s.seg + 1 });
      },
      addLocations: (locs) => {
        const s = get();
        if (s.status !== 'running' || !s.startedAt) return;
        const opts = s.activity === 'walk' ? WALK_FILTER : RUN_FILTER;
        const points = [...s.points];
        let distance = s.distance;
        let rejected = s.rejected;
        for (const l of [...locs].sort((a, b) => a.timestamp - b.timestamp)) {
          if (l.timestamp < s.startedAt - 5000) continue;
          const p: TrackPoint = {
            t: l.timestamp,
            lat: l.coords.latitude,
            lng: l.coords.longitude,
            alt: l.coords.altitude ?? null,
            acc: l.coords.accuracy ?? null,
            seg: s.seg,
          };
          const prev = points[points.length - 1];
          const verdict = judgePoint(prev, p, opts);
          if (verdict !== 'accept') {
            rejected++;
            continue;
          }
          if (prev && prev.seg === p.seg) distance += haversine(prev, p);
          points.push(p);
        }
        set({ points, distance, rejected });
      },
      setActivity: (activity) => set({ activity }),
      markNotified: (tv) => set({ lastNotificationAt: tv }),
      reset: () => set({ ...initial }),
    }),
    { name: 'kubat-active-run', storage: persistence.storage, version: 1 },
  ),
);

/** Active (moving) seconds: wall time minus pauses. */
export function activeSeconds(s: Pick<RunState, 'startedAt' | 'pausedAt' | 'pausedTotalMs' | 'status'>, now = Date.now()): number {
  if (!s.startedAt) return 0;
  const pausedNow = s.status === 'paused' && s.pausedAt ? now - s.pausedAt : 0;
  return Math.max(0, (now - s.startedAt - s.pausedTotalMs - pausedNow) / 1000);
}
