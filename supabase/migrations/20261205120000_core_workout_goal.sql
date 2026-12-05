-- Goals: optional separate weekly goal for core (ab) workouts. Off by default: one combined workout goal.
alter table public.profiles
  add column if not exists split_core boolean not null default false,
  add column if not exists core_workouts_per_week integer not null default 2 check (core_workouts_per_week between 1 and 14);
