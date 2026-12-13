// Fake Supabase data for screenshots.
const U = '00000000-0000-0000-0000-000000000001';
let n = 0; const id = () => `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`;
const pad = (x) => String(x).padStart(2, '0');
const day = (off) => { const d = new Date(); d.setDate(d.getDate() + off); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const iso = (off, h = 18) => { const d = new Date(); d.setDate(d.getDate() + off); d.setHours(h, 0, 0, 0); return d.toISOString(); };
const base = (o) => ({ id: id(), user_id: U, created_at: iso(-90), updated_at: iso(-1), ...o });
const T = {};
T.weigh_ins = []; for (let i = 60; i >= 0; i -= (i % 3 === 0 ? 1 : 2)) T.weigh_ins.push(base({ date: day(-i), weight_kg: +(84 - (60 - i) * 0.06 + Math.sin(i) * 0.4).toFixed(1), note: null, created_at: iso(-i, 7) }));
T.water_logs = []; for (let i = 13; i >= 0; i--) for (let k = 0; k < (i ? 6 : 3); k++) T.water_logs.push(base({ date: day(-i), amount_ml: 250, logged_at: iso(-i, 8 + k) }));
T.meal_entries = []; T.meal_entry_items = [];
const meals = [['breakfast', 'Oats with berries', 520, 24, 80, 12], ['lunch', 'Chicken rice bowl', 720, 52, 85, 18], ['dinner', 'Salmon & potatoes', 680, 44, 50, 30], ['snacks', 'Greek yogurt', 180, 18, 12, 5]];
for (let i = 13; i >= 0; i--) meals.forEach(([slot, title, kc, p, c, f], j) => {
  if (i === 0 && j > 1) return;
  const e = base({ date: day(-i), slot, title, note: null, source: 'ai', is_favorite: j === 0, logged_at: iso(-i, 8 + j * 4) });
  T.meal_entries.push(e);
  const v = 1 + ((i * 7 + j) % 5 - 2) * 0.08;
  T.meal_entry_items.push(base({ meal_entry_id: e.id, date: e.date, name: title, amount: '1 bowl', calories: Math.round(kc * v), protein_g: Math.round(p * v), carbs_g: Math.round(c * v), fat_g: Math.round(f * v), fiber_g: null, sugar_g: null, position: 0 }));
});
T.workout_templates = [base({ name: 'Push day', notes: null, position: 0, last_used_at: iso(-3) }), base({ name: 'Pull day', notes: null, position: 1, last_used_at: iso(-5) }), base({ name: 'Legs', notes: null, position: 2, last_used_at: iso(-1) })];
T.template_exercises = [];
const exs = [['barbell-bench-press', 'Barbell Bench Press'], ['barbell-squat', 'Barbell Squat'], ['Pullups', 'Pullups'], ['Plank', 'Plank']];
T.workout_templates.forEach((t, i) => exs.forEach(([eid, en], j) => T.template_exercises.push(base({ template_id: t.id, exercise_id: eid, exercise_name: en, position: j, sets: [{ reps: 8, weight_kg: 60 }, { reps: 8, weight_kg: 60 }], rest_seconds: null, notes: null, alternatives: j === 0 ? ['Machine_Chest_Press', 'Smith_Machine_Bench_Press'] : [] }))));
T.workouts = []; T.sets = [];
for (let i = 58; i >= 1; i -= 2 + (i % 3 === 0 ? 1 : 0)) {
  const w = base({ template_id: null, name: ['Push day', 'Pull day', 'Legs'][i % 3], notes: null, started_at: iso(-i, 18), ended_at: iso(-i, 19), duration_seconds: 3600 + (i % 7) * 120, total_volume_kg: 6000 + (58 - i) * 60 + (i % 4) * 300, total_sets: 15, pr_count: i % 5 === 0 ? 1 : 0 });
  T.workouts.push(w);
  if (w.pr_count) T.sets.push(base({ workout_id: w.id, workout_exercise_id: id(), exercise_id: exs[i % 3][0], position: 0, weight_kg: 60 + (58 - i), reps: 5, done: true, set_type: 'normal', is_pr: true, performed_at: w.started_at }));
}
T.profiles = []; T.foods = [
  base({ name: 'Pınar Cheddar slice', serving: '1 slice (20 g)', calories: 70, protein_g: 4.4, carbs_g: 0.4, fat_g: 5.6, fiber_g: null, sugar_g: 0.3, is_favorite: true, last_used_at: null }),
  base({ name: 'Olive oil', serving: '1 tbsp (14 g)', calories: 124, protein_g: 0, carbs_g: 0, fat_g: 14, fiber_g: null, sugar_g: null, is_favorite: false, last_used_at: null }),
]; T.saved_meals = []; T.saved_meal_items = []; T.exercises = []; T.runs = []; T.workout_exercises = []; T.body_measurements = [0, 14, 28, 42].map((k, i) => base({ date: day(-k), waist_cm: 86 - (3 - i) * 0.8, chest_cm: 102 + i * 0.3, hips_cm: null, arms_cm: 36 + i * 0.2, thighs_cm: null, neck_cm: 39, body_fat_pct: 21 - i * 0.6, note: null })).reverse();
T.creatine_logs = []; T.diet_day_flags = [];
T.drink_logs = [
  base({ date: day(0), logged_at: new Date(Date.now() - 3 * 3600e3).toISOString(), kind: 'caffeine', name: 'Filter coffee', volume_ml: 240, abv_pct: null, caffeine_mg: 95, alcohol_g: 0, calories: 2, meal_entry_id: null }),
  base({ date: day(0), logged_at: new Date(Date.now() - 45 * 60e3).toISOString(), kind: 'alcohol', name: 'Beer (50 cl)', volume_ml: 500, abv_pct: 5, caffeine_mg: 0, alcohol_g: 19.7, calories: 215, meal_entry_id: null }),
];
T.fasts = process.env.FASTING ? [base({ started_at: iso(-1, 21), ended_at: iso(0, 13), target_hours: 16 }), base({ started_at: new Date(Date.now() - 10.5 * 3600e3).toISOString(), ended_at: null, target_hours: 16 })] : [];
// strength sets for muscle volume / recap
T.workouts.slice(-6).forEach((w, i) => [0, 1, 2].forEach((k) => T.sets.push(base({ workout_id: w.id, workout_exercise_id: id(), exercise_id: exs[(i + k) % 3][0], position: k, weight_kg: 60 + k * 10, reps: 8, done: true, set_type: 'normal', is_pr: false, performed_at: w.started_at }))));
// PARTIAL=1: two days ago only breakfast was logged (triggers "Was … a full day of eating?").
if (process.env.PARTIAL) {
  const d = day(-2);
  const drop = new Set(T.meal_entries.filter((e) => e.date === d && e.slot !== 'breakfast').map((e) => e.id));
  T.meal_entries = T.meal_entries.filter((e) => !drop.has(e.id));
  T.meal_entry_items = T.meal_entry_items.filter((x) => !drop.has(x.meal_entry_id));
}
// Consents at the current document versions (NO_CONSENT=1 → empty: the consent gate shows).
const docs = require('fs').readFileSync(__dirname + '/../../src/features/legal/data/documents.generated.ts', 'utf8');
const ver = (id) => new RegExp(`"${id}": \\{\\s*"version": "([^"]+)"`).exec(docs)[1];
T.consents = process.env.NO_CONSENT ? [] : [['terms', 'accepted'], ['privacy', 'acknowledged'], ['health_consent', 'accepted']].map(([type, action]) =>
  base({ type, action, document_version: ver(type), locale: 'en', app_version: 'visual', created_at: iso(-30) }));
T.ai_usage = [];
module.exports = T;
