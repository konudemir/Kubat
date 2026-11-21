-- Goals screen: weekly workout goal, "on target" range and water quick-add buttons.
alter table public.profiles
  add column if not exists workouts_per_week integer not null default 3 check (workouts_per_week between 1 and 14),
  add column if not exists on_target_pct integer not null default 10 check (on_target_pct between 1 and 50),
  add column if not exists water_small_ml integer check (water_small_ml is null or (water_small_ml between 1 and 5000)),
  add column if not exists water_large_ml integer check (water_large_ml is null or (water_large_ml between 1 and 5000));
