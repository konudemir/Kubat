-- Sign-up metadata as the app sends it (birth year + the three sign-up choices).
create or replace function pg_temp.kubat_signup_meta(birth_year int, with_health boolean default true) returns jsonb
language sql as $$
  select jsonb_build_object(
    'birth_year', birth_year,
    'consents', jsonb_build_array(
      jsonb_build_object('type', 'terms', 'action', 'accepted', 'version', 'v1', 'locale', 'en', 'app_version', 'test'),
      jsonb_build_object('type', 'privacy', 'action', 'acknowledged', 'version', 'v1', 'locale', 'en', 'app_version', 'test')
    ) || case when with_health
      then jsonb_build_array(jsonb_build_object('type', 'health_consent', 'action', 'accepted', 'version', 'v1', 'locale', 'en', 'app_version', 'test'))
      else '[]'::jsonb end
  )
$$;

-- Shared fixtures for the SQL tests (included with \ir, run as postgres).
-- kubat_test_seed(u) creates an auth user and ONE row in EVERY user table.
-- A new user table must get a fixture row here, otherwise
-- 01_rls_isolation.test.sql fails ("no fixture row") — on purpose.
create or replace function pg_temp.kubat_test_seed(u uuid) returns void
language plpgsql as $$
declare
  tpl uuid := gen_random_uuid();
  wo uuid := gen_random_uuid();
  we uuid := gen_random_uuid();
  sm uuid := gen_random_uuid();
  me uuid := gen_random_uuid();
begin
  delete from auth.users where id = u; -- cascades: makes re-runs idempotent
  insert into auth.users (id, email, raw_user_meta_data) values (u, u::text || '@test.invalid', pg_temp.kubat_signup_meta(1990));
  insert into public.profiles (id, user_id) values (u, u);
  insert into public.exercises (user_id, name) values (u, 'Custom');
  insert into public.workout_templates (id, user_id, name) values (tpl, u, 'Push');
  insert into public.template_exercises (user_id, template_id, exercise_id, exercise_name) values (u, tpl, 'Barbell_Squat', 'Squat');
  insert into public.workouts (id, user_id, template_id, name, started_at) values (wo, u, tpl, 'W', now());
  insert into public.workout_exercises (id, user_id, workout_id, exercise_id, exercise_name) values (we, u, wo, 'Barbell_Squat', 'Squat');
  insert into public.sets (user_id, workout_id, workout_exercise_id, exercise_id, weight_kg, reps) values (u, wo, we, 'Barbell_Squat', 100, 5);
  insert into public.foods (user_id, name) values (u, 'Oats');
  insert into public.saved_meals (id, user_id, name) values (sm, u, 'Breakfast');
  insert into public.saved_meal_items (user_id, saved_meal_id, name) values (u, sm, 'Oats');
  insert into public.meal_entries (id, user_id, date, slot) values (me, u, current_date, 'lunch');
  insert into public.meal_entry_items (user_id, meal_entry_id, date, name) values (u, me, current_date, 'Rice');
  insert into public.water_logs (user_id, date, amount_ml) values (u, current_date, 250);
  insert into public.weigh_ins (user_id, date, weight_kg) values (u, current_date, 80);
  insert into public.body_measurements (user_id, date, waist_cm) values (u, current_date, 80);
  insert into public.runs (user_id, started_at) values (u, now());
  insert into public.creatine_logs (user_id, date, dose_g) values (u, current_date, 5);
  insert into public.diet_day_flags (user_id, date, status) values (u, current_date - 1, 'partial');
  insert into public.fasts (user_id, started_at, ended_at, target_hours) values (u, now() - interval '17 hours', now(), 16);
  insert into public.drink_logs (user_id, date, kind, name, volume_ml, alcohol_g) values (u, current_date, 'alcohol', 'Beer', 500, 19.7);
  insert into public.ai_usage (user_id, day, requests) values (u, current_date, 1);
  if to_regclass('public.consents') is not null then
    execute 'insert into public.consents (user_id, type, action, document_version, app_version) values ($1, ''terms'', ''accepted'', ''test'', ''test'')' using u;
  end if;
end;
$$;

-- Every public table that holds user data (has a user_id column).
create or replace function pg_temp.kubat_user_tables() returns setof text
language sql as $$
  select c.relname::text
  from pg_class c
  join pg_attribute a on a.attrelid = c.oid and a.attname = 'user_id' and not a.attisdropped
  where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p')
  order by 1
$$;

-- Act as a signed-in user (or anon when u is null) for the rest of the transaction.
create or replace function pg_temp.kubat_act_as(u uuid) returns void
language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(u::text, ''), true);
  perform set_config('request.jwt.claim.role', case when u is null then 'anon' else 'authenticated' end, true);
  execute format('set local role %I', case when u is null then 'anon' else 'authenticated' end);
end;
$$;
