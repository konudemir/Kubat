import { fetchAll, remove, save, useRows } from '@/lib/db';
import type { RunRow } from '@/lib/db-types';
import { newId } from '@/lib/id';
import { currentUserId } from '@/lib/session';
import { supabase } from '@/lib/supabase';
import { computeSplits, elevationGain, encodePolyline, pace, totalDistance, type TrackPoint } from './logic/geo';
import type { ActivityType } from './state/run';
import { t } from '@/lib/i18n';

/** Run list without the heavy `points` column. */
const LIST_COLUMNS =
  'id,user_id,activity_type,title,notes,started_at,ended_at,duration_seconds,elapsed_seconds,distance_m,avg_pace_s_per_km,elevation_gain_m,polyline,splits,created_at,updated_at';

export function useRuns() {
  return useRows({
    table: 'runs',
    key: ['list'],
    fetch: async () =>
      (await fetchAll<Omit<RunRow, 'points'>>((f, tv) => supabase.from('runs').select(LIST_COLUMNS).order('started_at', { ascending: false }).range(f, tv))).map(
        (r) => ({ ...r, points: [] }) as RunRow,
      ),
    match: () => true,
    sort: (a, b) => b.started_at.localeCompare(a.started_at),
  });
}

export function useRun(id: string) {
  return useRows({
    table: 'runs',
    key: ['one', id],
    fetch: async () => {
      const { data, error } = await supabase.from('runs').select('*').eq('id', id);
      if (error) throw Object.assign(new Error(error.message), { code: error.code });
      return data ?? [];
    },
    match: (r) => r.id === id,
  });
}

function defaultTitle(activity: ActivityType, startedAt: number): string {
  const h = new Date(startedAt).getHours();
  const part = h < 11 ? 'morning' : h < 15 ? 'midday' : h < 19 ? 'afternoon' : h < 22 ? 'evening' : 'night';
  const walk = activity === 'walk';
  const titles = {
    morning: walk ? t('Morning walk') : t('Morning run'),
    midday: walk ? t('Lunch walk') : t('Lunch run'),
    afternoon: walk ? t('Afternoon walk') : t('Afternoon run'),
    evening: walk ? t('Evening walk') : t('Evening run'),
    night: walk ? t('Night walk') : t('Night run'),
  };
  return titles[part];
}

/** Build + save the run row from recorded points. Returns its id. */
export function saveRun(input: { activity: ActivityType; startedAt: number; endedAt: number; activeSeconds: number; points: TrackPoint[] }): string {
  const id = newId();
  const distance = totalDistance(input.points);
  const now = new Date().toISOString();
  const row: RunRow = {
    id,
    user_id: currentUserId() ?? '',
    activity_type: input.activity,
    title: defaultTitle(input.activity, input.startedAt),
    notes: null,
    started_at: new Date(input.startedAt).toISOString(),
    ended_at: new Date(input.endedAt).toISOString(),
    duration_seconds: Math.round(input.activeSeconds),
    elapsed_seconds: Math.round((input.endedAt - input.startedAt) / 1000),
    distance_m: Math.round(distance * 10) / 10,
    avg_pace_s_per_km: (() => {
      const p = pace(input.activeSeconds, distance);
      return p === null ? null : Math.round(p);
    })(),
    elevation_gain_m: elevationGain(input.points),
    polyline: encodePolyline(input.points),
    splits: computeSplits(input.points, 1000),
    points: input.points.map((p) => [p.t, round6(p.lat), round6(p.lng), p.alt === null ? null : Math.round(p.alt * 10) / 10, p.seg]),
    created_at: now,
    updated_at: now,
  };
  save('runs', row);
  return id;
}

const round6 = (n: number) => Math.round(n * 1e6) / 1e6;

/** Decode the compact `points` column back to TrackPoints. */
export function decodePoints(raw: unknown): TrackPoint[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((p): p is (number | null)[] => Array.isArray(p) && p.length >= 3)
    .map((p) => ({ t: Number(p[0]), lat: Number(p[1]), lng: Number(p[2]), alt: p[3] === null || p[3] === undefined ? null : Number(p[3]), acc: null, seg: Number(p[4] ?? 0) }));
}

export function updateRun(run: RunRow, patch: Partial<Pick<RunRow, 'title' | 'notes' | 'activity_type'>>) {
  save('runs', { ...run, ...patch });
}

export function deleteRun(id: string) {
  remove('runs', id);
}
