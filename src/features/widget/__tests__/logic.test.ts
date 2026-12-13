import { readSnapshot, widgetView, type WidgetSnapshot } from '../logic';

const snap: WidgetSnapshot = {
  date: '2026-12-13',
  kcal: 1250,
  kcalGoal: 2400,
  proteinG: 95.4,
  proteinGoalG: 160,
  waterMl: 1500,
  waterGoalMl: 2500,
  waterText: '1.5 / 2.5 l',
  waterEmptyText: '0 / 2.5 l',
  creatine: true,
  streak: 12,
  dark: false,
  labels: { kcalLeft: 'kcal left', kcalOver: 'kcal over', protein: 'Protein {g} / {goal} g', water: 'Water {amount}', creatine: 'Creatine', streak: '{n}-day streak', openApp: 'Open Kubat' },
};

describe('widget view', () => {
  it('shows today', () => {
    const v = widgetView(snap, '2026-12-13');
    expect(v.kcalNumber).toBe('1 150');
    expect(v.kcalCaption).toBe('kcal left');
    expect(v.protein).toBe('Protein 95 / 160 g');
    expect(v.water).toBe('Water 1.5 / 2.5 l');
    expect(v.creatineDone).toBe(true);
    expect(v.streak).toBe('12-day streak');
    expect(v.kcalPct).toBeCloseTo(1250 / 2400);
  });
  it('an old snapshot is an empty new day', () => {
    const v = widgetView(snap, '2026-12-14');
    expect(v.kcalNumber).toBe('2 400');
    expect(v.water).toBe('Water 0 / 2.5 l');
    expect(v.creatineDone).toBe(false);
    expect(v.streak).toBe('12-day streak');
  });
  it('over the goal and hidden creatine', () => {
    const v = widgetView({ ...snap, kcal: 2600, creatine: null }, '2026-12-13');
    expect([v.kcalNumber, v.kcalCaption, v.over, v.creatine]).toEqual(['200', 'kcal over', true, null]);
  });
  it('reads stored text safely', () => {
    expect(readSnapshot(null)).toBeNull();
    expect(readSnapshot('{bad')).toBeNull();
    expect(readSnapshot(JSON.stringify(snap))?.streak).toBe(12);
  });
});
