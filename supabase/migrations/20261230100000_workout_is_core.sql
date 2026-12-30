-- 2026-12-30: the user's own answer to "is this a core workout?" (null = the app decides, workouts/logic/core.ts).
alter table public.workouts add column if not exists is_core boolean;

-- One-time fix asked for by the owner: their core workout of the last days counted as a normal one.
-- One account only (matched by hash, as in 20261225100000). Marks at most one workout: the most
-- core-heavy one since 2026-12-23 that the old rule (> 80 % ab sets) missed.
do $$
declare
  uid uuid;
  n integer;
begin
  select u.id into uid from auth.users u
  where encode(sha256(convert_to(lower(u.email), 'UTF8')), 'hex') = 'f5dce1a65a7a269eebed4297c4214d416b7f9c26645b1f3aeebce2ac652b0e45';
  if uid is null then
    raise notice 'core workout: no matching account, nothing marked';
    return;
  end if;

  with classified as (
    select s.workout_id,
      (s.exercise_id in ('Crunch', 'Cable_Crunch', 'Side_Plank', 'Russian_Twist', 'Ab_Wheel_Rollout', 'Dead_Bug', 'Mountain_Climbers', 'Hollow_Hold', 'Lying_Leg_Raise', 'Pallof_Press', 'Ab_Crunch_Machine', 'Plank', 'Hanging_Leg_Raise')
        or coalesce('abdominals' = any (e.primary_muscles), false)) as known,
      coalesce(e.name ~* '\m(abs?|abdominals?|core|crunch(es)?|sit[ -]?ups?|v[ -]?ups?|planks?|hollow|twists?|obliques?|side bends?|dead ?bugs?|bird ?dogs?|toes?[ -]to[ -]bar|kicks?|(leg|knee) raises?|heel (touch|touches|taps?)|roll ?outs?|mekik|kar[ıi]n)\M', false) as named
    from public.sets s
    join public.workouts w on w.id = s.workout_id and w.user_id = uid
    left join public.exercises e on e.user_id = uid and e.id::text = s.exercise_id
    where s.user_id = uid and s.done and s.set_type <> 'warmup'
      and w.started_at >= '2026-12-23 00:00:00+03'
  ), shares as (
    select workout_id, avg(known::int) as old_share, avg((known or named)::int) as share
    from classified group by workout_id
  ), pick as (
    select w.id from public.workouts w join shares x on x.workout_id = w.id
    where x.old_share <= 0.8 and (x.share >= 0.4 or w.name ~* '\m(core|abs?|kar[ıi]n)\M')
    order by x.share desc, w.started_at desc
    limit 1
  )
  update public.workouts set is_core = true where id in (select id from pick);
  get diagnostics n = row_count;
  raise notice 'core workout: % workout(s) marked', n;
end $$;
