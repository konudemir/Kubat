-- 2026-12-28: one-time removal of the owner's wrong Strong import (asked for by the owner).
-- One account only (matched by hash, as in 20261225100000). An import stamps every workout with the
-- same created_at; workouts logged in the app never share one. Only batches imported between 18:45 and
-- 18:50 Istanbul time on 2026-12-28 are touched. Workout exercises and sets go by cascade. Runs once.
do $$
declare
  t0 constant timestamptz := '2026-12-28 15:45:00+00';
  t1 constant timestamptz := '2026-12-28 15:50:00+00';
  uid uuid;
  n_workouts integer;
  n_exercises integer;
begin
  select u.id into uid from auth.users u
  where encode(sha256(convert_to(lower(u.email), 'UTF8')), 'hex') = 'f5dce1a65a7a269eebed4297c4214d416b7f9c26645b1f3aeebce2ac652b0e45';
  if uid is null then
    raise notice 'undo import: no matching account, nothing deleted';
    return;
  end if;

  create temp table import_batches on commit drop as
    select w.created_at from public.workouts w
    where w.user_id = uid and w.created_at >= t0 and w.created_at < t1
    group by w.created_at having count(*) > 1;

  delete from public.workouts w
  where w.user_id = uid and w.created_at in (select created_at from import_batches);
  get diagnostics n_workouts = row_count;

  -- Custom exercises the import added, unless something else uses them by now.
  delete from public.exercises e
  where e.user_id = uid and e.created_at in (select created_at from import_batches)
    and not exists (select 1 from public.workout_exercises x where x.user_id = uid and x.exercise_id = e.id::text)
    and not exists (select 1 from public.template_exercises x where x.user_id = uid
                    and (x.exercise_id = e.id::text or x.alternatives ? e.id::text));
  get diagnostics n_exercises = row_count;

  raise notice 'undo import: % workouts and % custom exercises deleted', n_workouts, n_exercises;
end $$;
