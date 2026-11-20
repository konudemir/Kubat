-- Part 2: display name on the profile + body measurements.
-- New migration (never edit an existing one).

-- profiles.display_name ------------------------------------------------------
alter table public.profiles add column if not exists display_name text not null default '';

-- body_measurements ----------------------------------------------------------
-- One row per logged date (by convention; logging again for a date updates it).
-- All values optional and metric: centimeters and percent.
create table public.body_measurements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  waist_cm numeric,
  chest_cm numeric,
  hips_cm numeric,
  arms_cm numeric,
  thighs_cm numeric,
  neck_cm numeric,
  body_fat_pct numeric check (body_fat_pct is null or (body_fat_pct >= 0 and body_fat_pct <= 100)),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index body_measurements_user_date_idx on public.body_measurements (user_id, date);

create trigger body_measurements_set_updated_at before update on public.body_measurements
  for each row execute function public.set_updated_at();

alter table public.body_measurements enable row level security;
create policy body_measurements_select_own on public.body_measurements
  for select to authenticated using (user_id = (select auth.uid()));
create policy body_measurements_insert_own on public.body_measurements
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy body_measurements_update_own on public.body_measurements
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy body_measurements_delete_own on public.body_measurements
  for delete to authenticated using (user_id = (select auth.uid()));

-- delete_my_data(): also wipe body measurements --------------------------------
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
  delete from public.body_measurements where user_id = uid;
  delete from public.runs where user_id = uid;
  delete from public.profiles where user_id = uid;
end;
$$;

revoke all on function public.delete_my_data() from public, anon;
grant execute on function public.delete_my_data() to authenticated;
