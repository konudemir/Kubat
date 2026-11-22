-- Security hardening (2026-11-21, Part A of the security & legal update).
-- New migration (never edit an existing one). Tested by supabase/tests/*.test.sql.
--
-- 1. anon (signed-out API key) can read/write NOTHING: revoke every table,
--    sequence and function grant from anon, now and for future objects.
-- 2. Functions: no EXECUTE for PUBLIC/anon on our helpers; every function has
--    a fixed search_path.
-- 3. Cross-account references: a child row (set, meal item, template exercise…)
--    must belong to the same user as its parent. Before this, user A could
--    insert a row pointing at user B's workout/meal id (FKs ignore RLS); B
--    could not see it, but it was a cross-tenant link and a uuid-existence oracle.
-- 4. ai_usage: per-user daily counter for the ai-meal Edge Function
--    (per-user limit + global daily cap). Written only by the server.

-- 1. anon gets nothing -------------------------------------------------------
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
revoke all on all functions in schema public from anon;
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on sequences from anon;
alter default privileges in schema public revoke all on functions from anon;
-- Functions are executable by PUBLIC by default in Postgres; stop that for new ones.
alter default privileges in schema public revoke execute on functions from public;

-- 2. functions ------------------------------------------------------------------
create or replace function public.protect_profile_premium()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'INSERT' then
      new.is_premium := false;
    else
      new.is_premium := old.is_premium;
    end if;
  end if;
  return new;
end;
$$;

-- Trigger functions are never called directly.
revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.protect_profile_premium() from public, anon, authenticated;
revoke all on function public.delete_my_data() from public, anon;
grant execute on function public.delete_my_data() to authenticated;

-- 3. children must belong to the parent's owner ---------------------------------
-- (id, user_id) unique on every parent, then composite FKs on the children.
-- NOT VALID first so the migration can never fail on old data; validation is
-- attempted right after (it only fails if a mismatched row already exists, in
-- which case the constraint still protects every new/updated row).
alter table public.workout_templates add constraint workout_templates_id_user_key unique (id, user_id);
alter table public.workouts add constraint workouts_id_user_key unique (id, user_id);
alter table public.workout_exercises add constraint workout_exercises_id_user_key unique (id, user_id);
alter table public.saved_meals add constraint saved_meals_id_user_key unique (id, user_id);
alter table public.meal_entries add constraint meal_entries_id_user_key unique (id, user_id);

alter table public.template_exercises
  add constraint template_exercises_template_owner_fk foreign key (template_id, user_id)
  references public.workout_templates (id, user_id) on delete cascade not valid;
alter table public.workouts
  add constraint workouts_template_owner_fk foreign key (template_id, user_id)
  references public.workout_templates (id, user_id) on delete set null (template_id) not valid;
alter table public.workout_exercises
  add constraint workout_exercises_workout_owner_fk foreign key (workout_id, user_id)
  references public.workouts (id, user_id) on delete cascade not valid;
alter table public.sets
  add constraint sets_workout_owner_fk foreign key (workout_id, user_id)
  references public.workouts (id, user_id) on delete cascade not valid;
alter table public.sets
  add constraint sets_workout_exercise_owner_fk foreign key (workout_exercise_id, user_id)
  references public.workout_exercises (id, user_id) on delete cascade not valid;
alter table public.saved_meal_items
  add constraint saved_meal_items_meal_owner_fk foreign key (saved_meal_id, user_id)
  references public.saved_meals (id, user_id) on delete cascade not valid;
alter table public.meal_entry_items
  add constraint meal_entry_items_entry_owner_fk foreign key (meal_entry_id, user_id)
  references public.meal_entries (id, user_id) on delete cascade not valid;

do $$
declare
  c record;
begin
  for c in
    select conrelid::regclass::text as tbl, conname
    from pg_constraint
    where connamespace = 'public'::regnamespace and contype = 'f' and not convalidated and conname like '%_owner_fk'
  loop
    begin
      execute format('alter table %s validate constraint %I', c.tbl, c.conname);
    exception when foreign_key_violation then
      raise warning 'constraint % on % left NOT VALID: existing rows reference another user''s parent', c.conname, c.tbl;
    end;
  end loop;
end;
$$;

-- 4. ai_usage (rate limits for the ai-meal Edge Function) ------------------------
create table public.ai_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  requests integer not null default 0 check (requests >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ai_usage_user_day_key unique (user_id, day)
);
create index ai_usage_day_idx on public.ai_usage (day);
create trigger ai_usage_set_updated_at before update on public.ai_usage
  for each row execute function public.set_updated_at();

-- Users may only SEE their own counter. No insert/update/delete policies and
-- no write grants: only the server (ai_usage_take, service role) writes it.
alter table public.ai_usage enable row level security;
revoke all on public.ai_usage from anon, authenticated;
grant select on public.ai_usage to authenticated;
create policy ai_usage_select_own on public.ai_usage
  for select to authenticated using (user_id = (select auth.uid()));

-- Atomically count one AI request. Returns 'ok', 'user_limit' or 'global_limit'.
-- Days are UTC. Only callable with the service role (the Edge Function).
create or replace function public.ai_usage_take(p_user uuid, p_user_limit integer, p_global_limit integer)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  d date := (now() at time zone 'utc')::date;
  used integer;
  total integer;
  jwt_role text := coalesce(
    nullif(current_setting('request.jwt.claim.role', true), ''),
    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role'
  );
begin
  -- Caller check (defence in depth on top of the EXECUTE grant).
  if jwt_role is distinct from 'service_role' and session_user not in ('postgres', 'supabase_admin') then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_user is null or p_user_limit < 0 or p_global_limit < 0 then
    raise exception 'bad arguments' using errcode = '22023';
  end if;
  -- Serialize all takes of the day so the global cap can't be raced past.
  perform pg_advisory_xact_lock(hashtext('kubat.ai_usage.' || d::text));
  select coalesce(sum(requests), 0) into total from public.ai_usage where day = d;
  if total >= p_global_limit then
    return 'global_limit';
  end if;
  insert into public.ai_usage (user_id, day, requests) values (p_user, d, 0)
    on conflict (user_id, day) do nothing;
  select requests into used from public.ai_usage where user_id = p_user and day = d;
  if used >= p_user_limit then
    return 'user_limit';
  end if;
  update public.ai_usage set requests = requests + 1 where user_id = p_user and day = d;
  return 'ok';
end;
$$;

revoke all on function public.ai_usage_take(uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.ai_usage_take(uuid, integer, integer) to service_role;
