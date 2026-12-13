-- 2026-12-13: caffeine & alcohol log, exercise alternatives.
-- New migration (never edit an existing one).

-- One row per drink. caffeine_mg / alcohol_g = pure caffeine / ethanol in the drink.
-- meal_entry_id: the food-log entry created for the drink's calories (soft link, no FK:
-- the meal can be deleted on its own).
create table public.drink_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  logged_at timestamptz not null default now(),
  kind text not null default 'alcohol' check (kind in ('caffeine', 'alcohol')),
  name text not null default '' check (char_length(name) <= 120),
  volume_ml numeric not null default 0 check (volume_ml >= 0 and volume_ml <= 5000),
  abv_pct numeric check (abv_pct is null or (abv_pct >= 0 and abv_pct <= 100)),
  caffeine_mg numeric not null default 0 check (caffeine_mg >= 0 and caffeine_mg <= 2000),
  alcohol_g numeric not null default 0 check (alcohol_g >= 0 and alcohol_g <= 1000),
  calories numeric not null default 0 check (calories >= 0 and calories <= 5000),
  meal_entry_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index drink_logs_user_date_idx on public.drink_logs (user_id, date);
create trigger drink_logs_set_updated_at before update on public.drink_logs
  for each row execute function public.set_updated_at();
alter table public.drink_logs enable row level security;
create policy drink_logs_select_own on public.drink_logs
  for select to authenticated using (user_id = (select auth.uid()));
create policy drink_logs_insert_own on public.drink_logs
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy drink_logs_update_own on public.drink_logs
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy drink_logs_delete_own on public.drink_logs
  for delete to authenticated using (user_id = (select auth.uid()));

-- Exercise alternatives: per template exercise (ids of other exercises, bundled or custom),
-- and per exercise for the user (exercise id -> list of ids).
alter table public.template_exercises
  add column if not exists alternatives jsonb not null default '[]'::jsonb
    check (jsonb_typeof(alternatives) = 'array');
alter table public.profiles
  add column if not exists exercise_alternatives jsonb not null default '{}'::jsonb
    check (jsonb_typeof(exercise_alternatives) = 'object');

-- delete_my_data() / delete_user_account() need no change: they clear every table with a user_id column.
