-- Part 3: onboarding answers on the profile.
-- Every existing account starts with onboarding_completed = false so the
-- setup flow shows on the next app open.
alter table public.profiles
  add column if not exists onboarding_completed boolean not null default false,
  add column if not exists sex text check (sex is null or sex in ('male', 'female')),
  add column if not exists birth_year integer check (birth_year is null or (birth_year between 1900 and 2100)),
  add column if not exists height_cm numeric check (height_cm is null or (height_cm > 50 and height_cm < 300)),
  add column if not exists goal text check (goal is null or goal in ('lose', 'maintain', 'gain')),
  add column if not exists goal_weight_kg numeric check (goal_weight_kg is null or (goal_weight_kg > 20 and goal_weight_kg < 400)),
  add column if not exists goal_pace text check (goal_pace is null or goal_pace in ('slow', 'steady', 'fast')),
  add column if not exists activity_level text check (activity_level is null or activity_level in ('sedentary', 'light', 'moderate', 'active'));
