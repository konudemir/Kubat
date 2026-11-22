-- 2026-11-22: timed / cardio sets, supersets, exercise tracking type and
-- AI-estimated vitamins & minerals on meal items. New migration (never edit an existing one).

-- sets: time and distance for timed (plank) and cardio (treadmill) sets ---------------
alter table public.sets
  add column if not exists duration_seconds integer check (duration_seconds is null or (duration_seconds >= 0 and duration_seconds <= 86400)),
  add column if not exists distance_m numeric check (distance_m is null or (distance_m >= 0 and distance_m <= 1000000));

-- supersets: exercises sharing a group label are done back to back ---------------------
alter table public.workout_exercises
  add column if not exists superset_group text check (superset_group is null or length(superset_group) between 1 and 16);
alter table public.template_exercises
  add column if not exists superset_group text check (superset_group is null or length(superset_group) between 1 and 16);

-- custom exercises: how a set is tracked ------------------------------------------------
alter table public.exercises
  add column if not exists tracking text not null default 'weight_reps'
    check (tracking in ('weight_reps', 'bodyweight', 'duration', 'cardio'));

-- meal items: AI-estimated micronutrients {"sodium_mg": 420, "vitamin_c_mg": 12, ...} ----
alter table public.meal_entry_items
  add column if not exists micros jsonb check (micros is null or jsonb_typeof(micros) = 'object');
alter table public.saved_meal_items
  add column if not exists micros jsonb check (micros is null or jsonb_typeof(micros) = 'object');
