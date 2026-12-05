import { ringSpec } from '../ringSpec';
import type { DayRing } from '../ring';

const day = (over: Partial<DayRing>): DayRing => ({ workout: false, core: false, calories: null, protein: null, body: false, partial: false, ...over });
const ON = { color: 'workouts', hit: true, opacity: 1 };

describe('ringSpec: core workouts split only when tracked separately', () => {
  it('off (default): any workout, core included, lights the whole top third', () => {
    expect(ringSpec(day({ core: true }), true)).toMatchObject({ split: false, top: ON, core: null });
    expect(ringSpec(day({ workout: true }), true)).toMatchObject({ split: false, top: ON, core: null });
    expect(ringSpec(day({}), true)).toMatchObject({ top: null, core: null });
  });

  it('on: normal workout = left piece, core workout = right piece', () => {
    expect(ringSpec(day({ core: true }), true, true)).toMatchObject({ split: true, top: null, core: ON });
    expect(ringSpec(day({ workout: true }), true, true)).toMatchObject({ split: true, top: ON, core: null });
    expect(ringSpec(day({ workout: true, core: true }), true, true)).toMatchObject({ top: ON, core: ON });
  });

  it('no ring when not shown', () => {
    expect(ringSpec(day({ workout: true }), false, true)).toBeNull();
  });
});
