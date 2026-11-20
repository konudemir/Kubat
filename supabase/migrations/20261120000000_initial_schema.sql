-- Kubat initial schema.
-- RULE: never edit this file after it has been pushed. Add a new migration.
-- Conventions: uuid ids (client-generated, default gen_random_uuid()),
-- user_id -> auth.users, created_at/updated_at, RLS "own rows only".
-- Units are always metric (kg, meters, ml, seconds).
-- gen_random_uuid() is built in (Postgres 13+).


-- updated_at helper --------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- profiles (settings) -------------------------------------------------------
-- id == auth user id (one row per user).
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  weight_unit text not null default 'kg' check (weight_unit in ('kg', 'lb')),
  distance_unit text not null default 'km' check (distance_unit in ('km', 'mi')),
  water_unit text not null default 'ml' check (water_unit in ('ml', 'floz')),
  theme text not null default 'dark' check (theme in ('system', 'light', 'dark')),
  calorie_target integer not null default 2200,
  protein_target_g integer not null default 150,
  carbs_target_g integer not null default 230,
  fat_target_g integer not null default 70,
  water_goal_ml integer not null default 2500,
  default_rest_seconds integer not null default 120,
  exercise_rest jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_id_is_user check (id = user_id)
);

-- exercises (custom only; built-ins are bundled in the app) ----------------
create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  equipment text not null default 'other',
  category text not null default 'strength',
  primary_muscles text[] not null default '{}',
  secondary_muscles text[] not null default '{}',
  instructions text[] not null default '{}',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- workout templates ---------------------------------------------------------
create table public.workout_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  notes text,
  position integer not null default 0,
  last_used_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- exercise_id is text: either a bundled exercise id (e.g. 'Barbell_Squat')
-- or the uuid of a custom row in public.exercises.
create table public.template_exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  template_id uuid not null references public.workout_templates (id) on delete cascade,
  exercise_id text not null,
  exercise_name text not null,
  position integer not null default 0,
  -- [{ "reps": 8, "weight_kg": 60 }, ...]
  sets jsonb not null default '[]'::jsonb,
  rest_seconds integer,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- workouts ------------------------------------------------------------------
create table public.workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  template_id uuid references public.workout_templates (id) on delete set null,
  name text not null,
  notes text,
  started_at timestamptz not null,
  ended_at timestamptz,
  duration_seconds integer not null default 0,
  total_volume_kg numeric not null default 0,
  total_sets integer not null default 0,
  pr_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.workout_exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  workout_id uuid not null references public.workouts (id) on delete cascade,
  exercise_id text not null,
  exercise_name text not null,
  position integer not null default 0,
  notes text,
  rest_seconds integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.sets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  workout_id uuid not null references public.workouts (id) on delete cascade,
  workout_exercise_id uuid not null references public.workout_exercises (id) on delete cascade,
  exercise_id text not null, -- denormalized for per-exercise history queries
  position integer not null default 0,
  weight_kg numeric not null default 0,
  reps integer not null default 0,
  done boolean not null default false,
  set_type text not null default 'normal' check (set_type in ('normal', 'warmup', 'drop', 'failure')),
  is_pr boolean not null default false,
  performed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- diet ------------------------------------------------------------------------
create table public.foods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  serving text not null default '1 serving',
  calories numeric not null default 0,
  protein_g numeric not null default 0,
  carbs_g numeric not null default 0,
  fat_g numeric not null default 0,
  fiber_g numeric,
  sugar_g numeric,
  is_favorite boolean not null default false,
  last_used_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.saved_meals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  notes text,
  is_favorite boolean not null default false,
  last_used_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.saved_meal_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  saved_meal_id uuid not null references public.saved_meals (id) on delete cascade,
  name text not null,
  amount text not null default '',
  calories numeric not null default 0,
  protein_g numeric not null default 0,
  carbs_g numeric not null default 0,
  fat_g numeric not null default 0,
  fiber_g numeric,
  sugar_g numeric,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.meal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  slot text not null check (slot in ('breakfast', 'lunch', 'dinner', 'snacks')),
  title text not null default '',
  note text,
  source text not null default 'manual' check (source in ('ai', 'saved_meal', 'food', 'manual', 'copy', 'recent')),
  is_favorite boolean not null default false,
  logged_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.meal_entry_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  meal_entry_id uuid not null references public.meal_entries (id) on delete cascade,
  date date not null, -- denormalized from meal_entries for day queries
  name text not null,
  amount text not null default '',
  calories numeric not null default 0,
  protein_g numeric not null default 0,
  carbs_g numeric not null default 0,
  fat_g numeric not null default 0,
  fiber_g numeric,
  sugar_g numeric,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.water_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  amount_ml numeric not null,
  logged_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.weigh_ins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  weight_kg numeric not null,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- runs ------------------------------------------------------------------------
create table public.runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  activity_type text not null default 'run' check (activity_type in ('run', 'walk')),
  title text not null default '',
  notes text,
  started_at timestamptz not null,
  ended_at timestamptz,
  duration_seconds integer not null default 0, -- moving time (excludes pauses)
  elapsed_seconds integer not null default 0,
  distance_m numeric not null default 0,
  avg_pace_s_per_km numeric,
  elevation_gain_m numeric,
  polyline text not null default '', -- Google encoded polyline (precision 5)
  splits jsonb not null default '[]'::jsonb, -- [{ "index": 1, "distance_m": 1000, "duration_s": 312, "pace_s_per_km": 312 }]
  points jsonb not null default '[]'::jsonb, -- [[t_ms, lat, lng, alt|null], ...]
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- indexes ---------------------------------------------------------------------
create index exercises_user_idx on public.exercises (user_id);
create index workout_templates_user_idx on public.workout_templates (user_id, position);
create index template_exercises_template_idx on public.template_exercises (template_id, position);
create index template_exercises_user_idx on public.template_exercises (user_id);
create index workouts_user_started_idx on public.workouts (user_id, started_at desc);
create index workout_exercises_workout_idx on public.workout_exercises (workout_id, position);
create index workout_exercises_user_idx on public.workout_exercises (user_id);
create index sets_workout_idx on public.sets (workout_id);
create index sets_workout_exercise_idx on public.sets (workout_exercise_id, position);
create index sets_user_exercise_idx on public.sets (user_id, exercise_id, performed_at desc);
create index foods_user_idx on public.foods (user_id);
create index saved_meals_user_idx on public.saved_meals (user_id);
create index saved_meal_items_meal_idx on public.saved_meal_items (saved_meal_id, position);
create index saved_meal_items_user_idx on public.saved_meal_items (user_id);
create index meal_entries_user_date_idx on public.meal_entries (user_id, date);
create index meal_entry_items_entry_idx on public.meal_entry_items (meal_entry_id, position);
create index meal_entry_items_user_date_idx on public.meal_entry_items (user_id, date);
create index water_logs_user_date_idx on public.water_logs (user_id, date);
create index weigh_ins_user_date_idx on public.weigh_ins (user_id, date);
create index runs_user_started_idx on public.runs (user_id, started_at desc);

-- updated_at triggers + RLS for every table -------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'exercises', 'workout_templates', 'template_exercises', 'workouts',
    'workout_exercises', 'sets', 'foods', 'saved_meals', 'saved_meal_items',
    'meal_entries', 'meal_entry_items', 'water_logs', 'weigh_ins', 'runs'
  ]
  loop
    execute format(
      'create trigger %I before update on public.%I for each row execute function public.set_updated_at()',
      t || '_set_updated_at', t
    );
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy %I on public.%I for select to authenticated using (user_id = (select auth.uid()))',
      t || '_select_own', t
    );
    execute format(
      'create policy %I on public.%I for insert to authenticated with check (user_id = (select auth.uid()))',
      t || '_insert_own', t
    );
    execute format(
      'create policy %I on public.%I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))',
      t || '_update_own', t
    );
    execute format(
      'create policy %I on public.%I for delete to authenticated using (user_id = (select auth.uid()))',
      t || '_delete_own', t
    );
  end loop;
end;
$$;

-- "Delete my data" (Profile screen). Runs with the caller's rights, so RLS
-- guarantees it only touches the caller's rows. Children cascade.
create or replace function public.delete_my_data()
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;
  delete from public.sets where user_id = uid;
  delete from public.workout_exercises where user_id = uid;
  delete from public.workouts where user_id = uid;
  delete from public.template_exercises where user_id = uid;
  delete from public.workout_templates where user_id = uid;
  delete from public.exercises where user_id = uid;
  delete from public.meal_entry_items where user_id = uid;
  delete from public.meal_entries where user_id = uid;
  delete from public.saved_meal_items where user_id = uid;
  delete from public.saved_meals where user_id = uid;
  delete from public.foods where user_id = uid;
  delete from public.water_logs where user_id = uid;
  delete from public.weigh_ins where user_id = uid;
  delete from public.runs where user_id = uid;
  delete from public.profiles where user_id = uid;
end;
$$;

revoke all on function public.delete_my_data() from public, anon;
grant execute on function public.delete_my_data() to authenticated;
