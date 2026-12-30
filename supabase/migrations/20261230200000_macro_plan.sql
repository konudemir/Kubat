-- 2026-12-30: which macros are locked and how the rest of the calories is split:
-- {"locked": ["protein_g"], "split": {"carbs_g": 60, "fat_g": 40} | null}. Read by features/goals/macroPlan.ts.
alter table public.profiles
  add column if not exists macro_plan jsonb not null default '{}'::jsonb
    check (jsonb_typeof(macro_plan) = 'object');
