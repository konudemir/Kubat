-- 2026-11-25: fasting timer. One row per fast; ended_at null = the fast in progress.
-- New migration (never edit an existing one).
create table public.fasts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  started_at timestamptz not null,
  ended_at timestamptz,
  target_hours numeric not null default 16 check (target_hours > 0 and target_hours <= 72),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ended_at is null or ended_at >= started_at)
);
create index fasts_user_started_idx on public.fasts (user_id, started_at);
create trigger fasts_set_updated_at before update on public.fasts
  for each row execute function public.set_updated_at();
alter table public.fasts enable row level security;
create policy fasts_select_own on public.fasts
  for select to authenticated using (user_id = (select auth.uid()));
create policy fasts_insert_own on public.fasts
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy fasts_update_own on public.fasts
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy fasts_delete_own on public.fasts
  for delete to authenticated using (user_id = (select auth.uid()));

-- delete_my_data() / delete_user_account() need no change: they clear every table with a user_id column.
