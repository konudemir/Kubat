import {
  bounds,
  computeSplits,
  currentPace,
  decodePolyline,
  elevationGain,
  encodePolyline,
  formatPace,
  haversine,
  judgePoint,
  movingTime,
  pace,
  totalDistance,
  type TrackPoint,
} from '../geo';

// ~111.195 m per 0.001° of latitude
const M_PER_MDEG = 111.19508;

/** Straight line north at `speed` m/s, one point per second. */
function line(n: number, speed: number, seg = 0, t0 = 0, lat0 = 41): TrackPoint[] {
  return Array.from({ length: n }, (_, i) => ({ lat: lat0 + (i * speed) / (M_PER_MDEG * 1000), lng: 29, t: t0 + i * 1000, alt: null, acc: 5, seg }));
}

describe('haversine', () => {
  it('0 for same point', () => expect(haversine({ lat: 41, lng: 29 }, { lat: 41, lng: 29 })).toBe(0));
  it('~111.19 km per degree of latitude', () => {
    expect(haversine({ lat: 0, lng: 0 }, { lat: 1, lng: 0 })).toBeCloseTo(111195, -1);
  });
  it('Istanbul -> Ankara ≈ 350 km', () => {
    const d = haversine({ lat: 41.0082, lng: 28.9784 }, { lat: 39.9334, lng: 32.8597 });
    expect(d / 1000).toBeGreaterThan(345);
    expect(d / 1000).toBeLessThan(355);
  });
});

describe('pace', () => {
  it('300 s for 1 km = 5:00/km', () => {
    expect(pace(300, 1000)).toBe(300);
    expect(formatPace(300)).toBe('5:00');
  });
  it('per mile', () => expect(pace(300, 1000, 1609.344)).toBeCloseTo(482.8, 1));
  it('null with no distance', () => {
    expect(pace(100, 0)).toBeNull();
    expect(formatPace(null)).toBe('–:–');
  });
  it('formats seconds with padding', () => expect(formatPace(307.4)).toBe('5:07'));
});

describe('judgePoint', () => {
  const base: TrackPoint = { lat: 41, lng: 29, t: 0, alt: null, acc: 5, seg: 0 };
  it('accepts the first point', () => expect(judgePoint(undefined, base)).toBe('accept'));
  it('rejects low accuracy', () => expect(judgePoint(undefined, { ...base, acc: 80 })).toBe('inaccurate'));
  it('rejects impossible speed jumps', () => {
    expect(judgePoint(base, { ...base, t: 1000, lat: 41.001 })).toBe('too-fast'); // 111 m in 1 s
  });
  it('rejects jitter', () => expect(judgePoint(base, { ...base, t: 1000, lat: 41.00001 })).toBe('jitter'));
  it('accepts a normal step', () => expect(judgePoint(base, { ...base, t: 1000, lat: 41.00003 })).toBe('accept'));
  it('accepts first point of a new segment even if far', () => expect(judgePoint(base, { ...base, t: 1000, lat: 41.01, seg: 1 })).toBe('accept'));
  it('rejects non-increasing time', () => expect(judgePoint(base, { ...base, t: 0, lat: 41.00003 })).toBe('stale'));
});

describe('distance, time and splits', () => {
  const run = line(601, 3.5); // 600 s at 3.5 m/s = 2100 m
  it('total distance', () => expect(totalDistance(run)).toBeCloseTo(2100, 0));
  it('moving time', () => expect(movingTime(run)).toBe(600));
  it('does not bridge pause gaps', () => {
    const a = line(11, 3, 0, 0);
    const b = line(11, 3, 1, 60_000, 41.01);
    expect(totalDistance([...a, ...b])).toBeCloseTo(60, 0);
    expect(movingTime([...a, ...b])).toBe(20);
  });
  it('per-km splits with interpolation + partial last split', () => {
    const s = computeSplits(run);
    expect(s).toHaveLength(3);
    expect(s[0].distance_m).toBe(1000);
    expect(s[0].duration_s).toBe(286); // 1000 / 3.5
    expect(s[0].pace_s_per_km).toBe(286);
    expect(s[1].duration_s).toBe(286);
    expect(s[2].distance_m).toBe(100);
    expect(s[2].pace_s_per_km).toBe(286);
  });
  it('per-mile splits', () => {
    const s = computeSplits(line(1001, 3.5), 1609.344);
    expect(s[0].distance_m).toBeCloseTo(1609.344);
    expect(s[0].duration_s).toBe(460);
  });
  it('no splits for tiny runs', () => expect(computeSplits(line(5, 3))).toEqual([]));
  it('current pace over recent window', () => expect(currentPace(run)).toBeCloseTo(285.7, 0));
});

describe('elevationGain', () => {
  const pts = (alts: (number | null)[]) => alts.map((alt, i) => ({ lat: 41, lng: 29, t: i * 1000, alt, acc: 5, seg: 0 }));
  it('ignores noise under threshold', () => expect(elevationGain(pts([100, 101, 100, 102, 100]))).toBe(0));
  it('sums real climbs', () => expect(elevationGain(pts([100, 105, 110, 104, 112]))).toBe(18));
  it('null without altitude', () => expect(elevationGain(pts([null, null]))).toBeNull());
});

describe('polyline', () => {
  it('encodes the Google reference example', () => {
    const pts = [
      { lat: 38.5, lng: -120.2 },
      { lat: 40.7, lng: -120.95 },
      { lat: 43.252, lng: -126.453 },
    ];
    expect(encodePolyline(pts)).toBe('_p~iF~ps|U_ulLnnqC_mqNvxq`@');
    expect(decodePolyline('_p~iF~ps|U_ulLnnqC_mqNvxq`@')).toEqual(pts);
  });
  it('round-trips', () => {
    const pts = line(20, 3).map(({ lat, lng }) => ({ lat, lng }));
    decodePolyline(encodePolyline(pts)).forEach((p, i) => {
      expect(p.lat).toBeCloseTo(pts[i].lat, 5);
      expect(p.lng).toBeCloseTo(pts[i].lng, 5);
    });
  });
  it('bounds', () => {
    expect(bounds([])).toBeNull();
    const b = bounds([{ lat: 1, lng: 2 }, { lat: 3, lng: 4 }], 0)!;
    expect(b[0]).toBeCloseTo(2 - 0.001);
  });
});
