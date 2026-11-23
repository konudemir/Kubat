/** Pure GPS math: distance, filtering, pace, splits, elevation, polyline. */

export type GeoPoint = { lat: number; lng: number };
export type TrackPoint = GeoPoint & {
  /** epoch ms */
  t: number;
  alt: number | null;
  /** horizontal accuracy in meters (null = unknown) */
  acc: number | null;
  /** segment index; a new segment starts after each pause */
  seg: number;
};

const R = 6371008.8; // mean Earth radius (m)
const rad = (d: number) => (d * Math.PI) / 180;

/** Great-circle distance in meters (haversine). */
export function haversine(a: GeoPoint, b: GeoPoint): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export type FilterOptions = {
  /** reject fixes with worse accuracy (m) */
  maxAccuracy: number;
  /** reject implied speeds above this (m/s) */
  maxSpeed: number;
  /** ignore moves smaller than this (m) to kill standing-still jitter */
  minMove: number;
};

export const RUN_FILTER: FilterOptions = { maxAccuracy: 25, maxSpeed: 9, minMove: 2 };
export const WALK_FILTER: FilterOptions = { maxAccuracy: 25, maxSpeed: 4, minMove: 2 };

export type FilterVerdict = 'accept' | 'inaccurate' | 'too-fast' | 'jitter' | 'stale';

/**
 * Decide whether to keep a new fix given the last accepted point
 * (same segment). First point of a segment only needs good accuracy.
 */
export function judgePoint(prev: TrackPoint | undefined, p: TrackPoint, o: FilterOptions = RUN_FILTER): FilterVerdict {
  if (p.acc !== null && p.acc > o.maxAccuracy) return 'inaccurate';
  if (!prev || prev.seg !== p.seg) return 'accept';
  const dt = (p.t - prev.t) / 1000;
  if (dt <= 0) return 'stale';
  const d = haversine(prev, p);
  if (d < o.minMove) return 'jitter';
  if (d / dt > o.maxSpeed) return 'too-fast';
  return 'accept';
}

/** Total distance (m), not bridging pause gaps between segments. */
export function totalDistance(points: readonly TrackPoint[]): number {
  let d = 0;
  for (let i = 1; i < points.length; i++) if (points[i].seg === points[i - 1].seg) d += haversine(points[i - 1], points[i]);
  return d;
}

/** Pace in seconds per km (or per `unitMeters`). null when no distance. */
export function pace(seconds: number, meters: number, unitMeters = 1000): number | null {
  if (!(meters > 0) || !(seconds > 0)) return null;
  return (seconds / meters) * unitMeters;
}

/** "5:07" from seconds-per-unit; "–:–" when null/absurd. */
export function formatPace(secPerUnit: number | null): string {
  if (secPerUnit === null || !Number.isFinite(secPerUnit) || secPerUnit > 3600) return '–:–';
  const s = Math.round(secPerUnit);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export type Split = { index: number; distance_m: number; duration_s: number; pace_s_per_km: number; elevation_gain_m?: number };

/**
 * Splits every `unitMeters` (1000 = per km), using moving time only
 * (time across pause gaps is not counted). Times are interpolated at
 * the exact split boundary. The final partial split is included if > 50 m.
 */
export function computeSplits(points: readonly TrackPoint[], unitMeters = 1000): Split[] {
  const splits: Split[] = [];
  let dist = 0;
  let time = 0;
  let splitStartDist = 0;
  let splitStartTime = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    if (a.seg !== b.seg) continue;
    const d = haversine(a, b);
    const dt = (b.t - a.t) / 1000;
    let remainingD = d;
    let remainingT = dt;
    while (dist + remainingD >= splitStartDist + unitMeters && remainingD > 0) {
      const need = splitStartDist + unitMeters - dist;
      const frac = need / remainingD;
      const tAt = time + remainingT * frac;
      const dur = tAt - splitStartTime;
      splits.push({ index: splits.length + 1, distance_m: unitMeters, duration_s: Math.round(dur), pace_s_per_km: Math.round((dur / unitMeters) * 1000) });
      dist += need;
      time = tAt;
      remainingD -= need;
      remainingT -= remainingT * frac;
      splitStartDist = dist;
      splitStartTime = time;
    }
    dist += remainingD;
    time += remainingT;
  }
  const lastD = dist - splitStartDist;
  if (lastD > 50) {
    const dur = time - splitStartTime;
    splits.push({ index: splits.length + 1, distance_m: Math.round(lastD), duration_s: Math.round(dur), pace_s_per_km: Math.round((dur / lastD) * 1000) });
  }
  return splits;
}

/** Moving time (s): sum of time between consecutive points in the same segment. */
export function movingTime(points: readonly TrackPoint[]): number {
  let tv = 0;
  for (let i = 1; i < points.length; i++) if (points[i].seg === points[i - 1].seg) tv += (points[i].t - points[i - 1].t) / 1000;
  return tv;
}

/**
 * Elevation gain with hysteresis (ignores GPS altitude noise below `threshold` m).
 * Returns null if fewer than 2 points have altitude.
 */
export function elevationGain(points: readonly TrackPoint[], threshold = 3): number | null {
  const alts = points.map((p) => p.alt).filter((a): a is number => a !== null && Number.isFinite(a));
  if (alts.length < 2) return null;
  let gain = 0;
  let ref = alts[0];
  for (const a of alts) {
    if (a - ref >= threshold) {
      gain += a - ref;
      ref = a;
    } else if (ref - a >= threshold) {
      ref = a;
    }
  }
  return Math.round(gain);
}

/** Current pace over the last `windowSec` seconds of the active segment. */
export function currentPace(points: readonly TrackPoint[], windowSec = 30, unitMeters = 1000): number | null {
  if (points.length < 2) return null;
  const last = points[points.length - 1];
  const recent = points.filter((p) => p.seg === last.seg && p.t >= last.t - windowSec * 1000);
  if (recent.length < 2) return null;
  return pace((recent[recent.length - 1].t - recent[0].t) / 1000, totalDistance(recent), unitMeters);
}

// ---- Google encoded polyline (precision 5) ---------------------------------
export function encodePolyline(points: readonly GeoPoint[]): string {
  let out = '';
  let pLat = 0;
  let pLng = 0;
  const enc = (v: number) => {
    let n = v < 0 ? ~(v << 1) : v << 1;
    let s = '';
    while (n >= 0x20) {
      s += String.fromCharCode((0x20 | (n & 0x1f)) + 63);
      n >>= 5;
    }
    return s + String.fromCharCode(n + 63);
  };
  for (const p of points) {
    const lat = Math.round(p.lat * 1e5);
    const lng = Math.round(p.lng * 1e5);
    out += enc(lat - pLat) + enc(lng - pLng);
    pLat = lat;
    pLng = lng;
  }
  return out;
}

export function decodePolyline(str: string): GeoPoint[] {
  const out: GeoPoint[] = [];
  let i = 0;
  let lat = 0;
  let lng = 0;
  const next = () => {
    let result = 0;
    let shift = 0;
    let b: number;
    do {
      b = str.charCodeAt(i++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20 && i < str.length + 1);
    return result & 1 ? ~(result >> 1) : result >> 1;
  };
  while (i < str.length) {
    lat += next();
    lng += next();
    out.push({ lat: lat / 1e5, lng: lng / 1e5 });
  }
  return out;
}

/** [west, south, east, north] bounds with padding fraction. */
export function bounds(points: readonly GeoPoint[], pad = 0.15): [number, number, number, number] | null {
  if (!points.length) return null;
  let w = Infinity;
  let s = Infinity;
  let e = -Infinity;
  let n = -Infinity;
  for (const p of points) {
    w = Math.min(w, p.lng);
    e = Math.max(e, p.lng);
    s = Math.min(s, p.lat);
    n = Math.max(n, p.lat);
  }
  const dx = Math.max((e - w) * pad, 0.001);
  const dy = Math.max((n - s) * pad, 0.001);
  return [w - dx, s - dy, e + dx, n + dy];
}
