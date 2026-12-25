-- 2026-12-25: kg or lb per exercise + one-time fix of the owner's machine weights.

-- The user's own choice per exercise (exercise id -> 'kg' | 'lb'); missing = default for its equipment.
-- Weights stay stored in kg; this only says how they are typed and shown.
alter table public.profiles
  add column if not exists exercise_units jsonb not null default '{}'::jsonb
    check (jsonb_typeof(exercise_units) = 'object');

-- One-time data fix, one account only: the owner typed pounds for machine and cable exercises
-- while the app was in kg, so those numbers were stored as kg. Turn them into real kg (x 0.45359237,
-- not rounded: 100 shows as exactly 100 lb, and dividing by the factor undoes it).
-- The account is matched by a hash so no e-mail address is in the repo. It does nothing when the
-- account isn't there (tests) or when the app was set to lb (then the values were converted already).
do $$
declare
  k constant numeric := 0.45359237;
  machines constant text[] := array[
    'Cable_Crossover', 'Cable_Crunch', 'Cable_Curl', 'Cable_Glute_Kickback',
    'Cable_Lateral_Raise', 'Cable_Overhead_Triceps_Extension', 'Close-Grip_Lat_Pulldown', 'Face_Pull',
    'Pallof_Press', 'Seated_Cable_Rows', 'Straight-Arm_Pulldown', 'Triceps_Pushdown',
    'Wide-Grip_Lat_Pulldown', 'Ab_Crunch_Machine', 'Assisted_Pull-Up', 'Calf_Press_Leg_Press',
    'Hack_Squat', 'Hip_Abduction_Machine', 'Hip_Adduction_Machine', 'Incline_Chest_Press_Machine',
    'Iso-Lateral_Row', 'Leg_Extensions', 'Leg_Press', 'Lying_Leg_Curls',
    'Machine_Bicep_Curl', 'Machine_Chest_Press', 'Machine_Lateral_Raise', 'Machine_Shoulder_Press',
    'Machine_Triceps_Extension', 'Pec_Deck_Fly', 'Reverse_Fly_Machine', 'Seated_Calf_Raise',
    'Seated_Leg_Curl', 'Seated_Leg_Press', 'Smith_Machine_Bench_Press', 'Smith_Machine_Squat',
    'Standing_Calf_Raises'
  ];
  uid uuid;
  n_sets integer;
  n_templates integer;
begin
  select p.user_id into uid
  from auth.users u
  join public.profiles p on p.user_id = u.id and p.weight_unit = 'kg'
  where encode(sha256(convert_to(lower(u.email), 'UTF8')), 'hex') = 'f5dce1a65a7a269eebed4297c4214d416b7f9c26645b1f3aeebce2ac652b0e45';
  if uid is null then
    raise notice 'machine weights: no matching account in kg, nothing converted';
    return;
  end if;

  -- The bundled ones above, custom exercises filed under machine/cable, and custom ones without
  -- useful equipment whose name says machine or cable (same rule as logic/weightUnit.ts).
  create temp table machine_ids on commit drop as
    select unnest(machines) as id
    union
    select e.id::text from public.exercises e
    where e.user_id = uid
      and (e.equipment in ('machine', 'cable') or (e.equipment = 'other' and e.name ~* '\m(machine|smith|plate loaded|cable)\M'));

  create temp table touched on commit drop as
    select distinct s.workout_id from public.sets s
    where s.user_id = uid and s.weight_kg > 0 and s.exercise_id in (select id from machine_ids);

  update public.sets s set weight_kg = s.weight_kg * k
  where s.user_id = uid and s.weight_kg > 0 and s.exercise_id in (select id from machine_ids);
  get diagnostics n_sets = row_count;

  -- Same sum as totalVolume() in the app: working sets, 1 decimal.
  update public.workouts w
  set total_volume_kg = coalesce((
    select round(sum(s.weight_kg * s.reps), 1) from public.sets s
    where s.workout_id = w.id and s.user_id = uid and s.done and s.set_type <> 'warmup'), 0)
  where w.user_id = uid and w.id in (select workout_id from touched);

  update public.template_exercises te
  set sets = (
    select jsonb_agg(
      case when jsonb_typeof(x.v -> 'weight_kg') = 'number'
        then jsonb_set(x.v, '{weight_kg}', to_jsonb((x.v ->> 'weight_kg')::numeric * k))
        else x.v end
      order by x.i)
    from jsonb_array_elements(te.sets) with ordinality as x(v, i))
  where te.user_id = uid
    and te.exercise_id in (select id from machine_ids)
    and jsonb_typeof(te.sets) = 'array'
    and jsonb_array_length(te.sets) > 0;
  get diagnostics n_templates = row_count;

  raise notice 'machine weights: % sets and % template exercises converted', n_sets, n_templates;
end $$;
