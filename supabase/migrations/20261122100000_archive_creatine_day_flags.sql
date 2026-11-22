-- 2026-11-22: archived workout templates, creatine (profile setup + daily log),
-- and "was this a full day of eating?" answers for partially logged days.
-- New migration (never edit an existing one).

-- workout_templates.archived_at ------------------------------------------------
alter table public.workout_templates add column if not exists archived_at timestamptz;

-- profiles: creatine setup ---------------------------------------------------------
alter table public.profiles
  add column if not exists creatine_setup_done boolean not null default false,
  add column if not exists creatine_used_before boolean,
  add column if not exists creatine_frequency text check (creatine_frequency is null or creatine_frequency in ('daily', 'most_days', 'sometimes')),
  add column if not exists creatine_dose_g numeric check (creatine_dose_g is null or (creatine_dose_g > 0 and creatine_dose_g <= 50)),
  add column if not exists creatine_since date;

-- creatine_logs: one row per day the user took creatine ----------------------------
-- Ids are stable per (user, date) on the client, so two devices upsert the same row.
create table public.creatine_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  dose_g numeric check (dose_g is null or (dose_g > 0 and dose_g <= 50)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index creatine_logs_user_date_idx on public.creatine_logs (user_id, date);
create trigger creatine_logs_set_updated_at before update on public.creatine_logs
  for each row execute function public.set_updated_at();
alter table public.creatine_logs enable row level security;
create policy creatine_logs_select_own on public.creatine_logs
  for select to authenticated using (user_id = (select auth.uid()));
create policy creatine_logs_insert_own on public.creatine_logs
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy creatine_logs_update_own on public.creatine_logs
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy creatine_logs_delete_own on public.creatine_logs
  for delete to authenticated using (user_id = (select auth.uid()));

-- diet_day_flags: answer to "Was <date> a full day of eating?" ---------------------
-- status: full (counts) | partial (excluded from averages, on-target counts and TDEE)
--         | skipped (sheet closed without answering; not asked again, left out of TDEE).
create table public.diet_day_flags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  status text not null check (status in ('full', 'partial', 'skipped')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index diet_day_flags_user_date_idx on public.diet_day_flags (user_id, date);
create trigger diet_day_flags_set_updated_at before update on public.diet_day_flags
  for each row execute function public.set_updated_at();
alter table public.diet_day_flags enable row level security;
create policy diet_day_flags_select_own on public.diet_day_flags
  for select to authenticated using (user_id = (select auth.uid()));
create policy diet_day_flags_insert_own on public.diet_day_flags
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy diet_day_flags_update_own on public.diet_day_flags
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy diet_day_flags_delete_own on public.diet_day_flags
  for delete to authenticated using (user_id = (select auth.uid()));

-- delete_my_data(): also wipe the new tables ---------------------------------------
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
  delete from public.creatine_logs where user_id = uid;
  delete from public.diet_day_flags where user_id = uid;
  delete from public.runs where user_id = uid;
  delete from public.profiles where user_id = uid;
end;
$$;

revoke all on function public.delete_my_data() from public, anon;
grant execute on function public.delete_my_data() to authenticated;
