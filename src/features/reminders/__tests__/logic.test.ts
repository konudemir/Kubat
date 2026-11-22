import { diffSchedule, formatTime, ID_PREFIX, planReminders, reminderTimes, shouldOfferWeighReminder, waterHours, type ReminderInput } from '../logic';

const base = (p: Partial<ReminderInput> = {}): ReminderInput => ({
  now: new Date(2026, 10, 22, 6, 0),
  weigh: { enabled: false, hour: 7, minute: 30 },
  creatine: { enabled: false, hour: 9, minute: 0 },
  water: { enabled: false, startHour: 9, endHour: 21, everyHours: 3 },
  weighedToday: false,
  creatineTakenToday: false,
  creatineDoseG: 5,
  waterMlToday: 0,
  waterGoalMl: 2500,
  formatWater: (ml) => `${ml} ml`,
  ...p,
});

describe('planReminders', () => {
  it('nothing when everything is off', () => {
    expect(planReminders(base())).toEqual([]);
  });
  it('weigh-in for the next 3 days, skipping today once weighed', () => {
    const on = { enabled: true, hour: 7, minute: 30 };
    expect(planReminders(base({ weigh: on })).map((r) => r.id)).toEqual([`${ID_PREFIX}weigh-2026-11-22`, `${ID_PREFIX}weigh-2026-11-23`, `${ID_PREFIX}weigh-2026-11-24`]);
    expect(planReminders(base({ weigh: on, weighedToday: true })).map((r) => r.id)).toEqual([`${ID_PREFIX}weigh-2026-11-23`, `${ID_PREFIX}weigh-2026-11-24`]);
  });
  it('never schedules in the past', () => {
    const r = planReminders(base({ now: new Date(2026, 10, 22, 8, 0), weigh: { enabled: true, hour: 7, minute: 30 } }));
    expect(r[0].id).toBe(`${ID_PREFIX}weigh-2026-11-23`);
  });
  it('creatine skips today once taken and names the dose', () => {
    const r = planReminders(base({ creatine: { enabled: true, hour: 9, minute: 0 }, creatineTakenToday: true }));
    expect(r[0].id).toBe(`${ID_PREFIX}creatine-2026-11-23`);
    expect(r[0].body).toContain('5 g');
  });
  it('water every N hours, skipping today once the goal is reached', () => {
    const water = { enabled: true, startHour: 9, endHour: 21, everyHours: 3 };
    expect(waterHours(water)).toEqual([9, 12, 15, 18, 21]);
    const today = planReminders(base({ water, waterMlToday: 1000, days: 1 }));
    expect(today).toHaveLength(5);
    expect(today[0].body).toBe('1500 ml to go today.');
    expect(planReminders(base({ water, waterMlToday: 2600, days: 1 }))).toEqual([]);
  });
});

describe('diffSchedule', () => {
  it('cancels stale Kubat reminders (and the legacy one), keeps others, adds missing', () => {
    const planned = planReminders(base({ weigh: { enabled: true, hour: 7, minute: 30 }, days: 1 }));
    const d = diffSchedule(['kubat-weigh-in-reminder', `${ID_PREFIX}weigh-2026-11-20`, 'rest-timer-abc'], planned);
    expect(d.cancel).toEqual(['kubat-weigh-in-reminder', `${ID_PREFIX}weigh-2026-11-20`]);
    expect(d.add.map((p) => p.id)).toEqual([`${ID_PREFIX}weigh-2026-11-22`]);
    expect(diffSchedule([`${ID_PREFIX}weigh-2026-11-22`], planned)).toEqual({ cancel: [], add: [] });
  });
});

describe('weigh-in reminder offer', () => {
  it('asks once, again a week after "not now", never after "don\'t ask again"', () => {
    expect(shouldOfferWeighReminder('ask', null, false, '2026-11-22')).toBe(true);
    expect(shouldOfferWeighReminder('ask', null, true, '2026-11-22')).toBe(false);
    expect(shouldOfferWeighReminder('never', null, false, '2026-11-22')).toBe(false);
    expect(shouldOfferWeighReminder('done', null, false, '2026-11-22')).toBe(false);
    expect(shouldOfferWeighReminder('later', '2026-11-20', false, '2026-11-22')).toBe(false);
    expect(shouldOfferWeighReminder('later', '2026-11-15', false, '2026-11-22')).toBe(true);
  });
  it('formats and lists times', () => {
    expect(formatTime(7, 5)).toBe('07:05');
    const t = reminderTimes(5, 6);
    expect(t.map((x) => formatTime(x.hour, x.minute))).toEqual(['05:00', '05:30', '06:00']);
  });
});
