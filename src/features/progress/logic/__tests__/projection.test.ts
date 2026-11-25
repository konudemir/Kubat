import { addDays } from '@/lib/dates';
import { goalProjection, projectionLine } from '../projection';

const REF = '2026-11-25';
/** One weigh-in every 2 days for 28 days, changing `perDay` kg a day, ending at `end` on REF. */
const series = (end: number, perDay: number) =>
  Array.from({ length: 14 }, (_, i) => {
    const d = -26 + i * 2;
    return { date: addDays(REF, d), weight_kg: end + perDay * d };
  });

describe('goalProjection', () => {
  it('null without a goal', () => expect(goalProjection(series(80, -0.1), null, REF)).toBeNull());
  it('needs enough weigh-ins', () => expect(goalProjection(series(80, -0.1).slice(-3), 75, REF)).toEqual({ kind: 'not-enough' }));
  it('date at the current pace', () => {
    const p = goalProjection(series(80, -0.1), 75, REF);
    expect(p).toMatchObject({ kind: 'eta', current: 80, perWeek: -0.7, days: 50, date: addDays(REF, 50) });
  });
  it('moving away from the goal', () => expect(goalProjection(series(80, 0.05), 75, REF)?.kind).toBe('away'));
  it('holding steady', () => expect(goalProjection(series(80, 0.001), 75, REF)?.kind).toBe('flat'));
  it('reached', () => expect(goalProjection(series(75.1, -0.05), 75, REF)?.kind).toBe('reached'));
  it('too far', () => expect(goalProjection(series(120, -0.01 - 0.0001), 60, REF)?.kind).toBe('far'));
  it('gaining toward a higher goal', () => expect(goalProjection(series(70, 0.05), 72, REF)?.kind).toBe('eta'));
  it('line from today to the goal', () => {
    const p = goalProjection(series(80, -0.1), 75, REF);
    expect(projectionLine(p, 75, REF)).toEqual([
      { date: REF, weight_kg: 80 },
      { date: addDays(REF, 50), weight_kg: 75 },
    ]);
  });
});
