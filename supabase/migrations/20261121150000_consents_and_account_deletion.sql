-- Consents + real account deletion (2026-11-21, Part B of the security & legal update).
-- New migration (never edit an existing one). Tested by supabase/tests/*.test.sql.
--
-- 1. consents: append-only log of acceptances / acknowledgements / withdrawals
--    with document version, language, app version and SERVER time.
-- 2. Sign-up trigger: the app sends the three sign-up choices + birth year as
--    user metadata (there is no session yet when e-mail confirmation is on).
--    The trigger refuses to create the account without the required consents
--    (Terms + explicit health-data consent; the Privacy Notice tick is optional)
--    or for anyone under 18, and writes the consent rows.
-- 3. delete_user_account(uid): deletes every row of a user in every public
--    table (service role only, used by the delete-account Edge Function, which
--    then deletes the auth user itself).
-- 4. delete_my_data(): now covers every user table automatically (except the
--    consent log and the AI usage counter, which belong to the account).

-- 1. consents ------------------------------------------------------------------
create table public.consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  type text not null check (type in ('terms', 'privacy', 'health_consent', 'ai_notice')),
  action text not null check (action in ('accepted', 'acknowledged', 'withdrawn')),
  document_version text not null check (length(document_version) between 1 and 64),
  locale text check (locale is null or locale in ('en', 'tr')),
  app_version text not null default '' check (length(app_version) <= 64),
  created_at timestamptz not null default now(),
  constraint consents_valid_action check (
    (type = 'terms' and action = 'accepted')
    or (type = 'privacy' and action = 'acknowledged')
    or (type = 'health_consent' and action in ('accepted', 'withdrawn'))
    or (type = 'ai_notice' and action = 'acknowledged')
  )
);
create index consents_user_idx on public.consents (user_id, type, created_at desc);

-- created_at is always the server's clock (a client can't backdate a consent).
create or replace function public.consents_stamp()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.created_at := now();
  return new;
end;
$$;
revoke all on function public.consents_stamp() from public, anon, authenticated;
create trigger consents_stamp before insert on public.consents
  for each row execute function public.consents_stamp();

-- Append-only: users may read and add their own rows, never change or delete them.
alter table public.consents enable row level security;
revoke all on public.consents from anon, authenticated;
grant select, insert on public.consents to authenticated;
create policy consents_select_own on public.consents
  for select to authenticated using (user_id = (select auth.uid()));
create policy consents_insert_own on public.consents
  for insert to authenticated with check (user_id = (select auth.uid()));

-- 2. sign-up: required consents + 18+ -------------------------------------------
-- raw_user_meta_data = {
--   "birth_year": 1990,
--   "consents": [{ "type": "terms", "action": "accepted", "version": "…", "locale": "en", "app_version": "…" }, …]
-- }
create or replace function public.handle_new_user_legal()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  byear_text text := meta ->> 'birth_year';
  byear integer;
  c jsonb;
  has_terms boolean := false;
  has_health boolean := false;
begin
  -- Only runs as the auth trigger (caller check: never callable as an RPC, see revoke below).
  if byear_text is null or byear_text !~ '^\d{4}$' then
    raise exception 'kubat: birth year required' using errcode = '22023';
  end if;
  byear := byear_text::integer;
  if byear < 1900 or extract(year from now())::integer - byear < 18 then
    raise exception 'kubat: must be 18 or older' using errcode = '22023';
  end if;

  if jsonb_typeof(meta -> 'consents') = 'array' then
    for c in select * from jsonb_array_elements(meta -> 'consents') loop
      if c ->> 'type' = 'terms' and c ->> 'action' = 'accepted' then has_terms := true; end if;
      if c ->> 'type' = 'health_consent' and c ->> 'action' = 'accepted' then has_health := true; end if;
    end loop;
  end if;
  -- (a) Terms and (c) health-data consent are required; (b) the Privacy Notice is an
  -- acknowledgement and is recorded only when ticked.
  if not (has_terms and has_health) then
    raise exception 'kubat: required consents missing' using errcode = '22023';
  end if;

  insert into public.consents (user_id, type, action, document_version, locale, app_version)
  select new.id, x ->> 'type', x ->> 'action', left(x ->> 'version', 64),
    case when x ->> 'locale' in ('en', 'tr') then x ->> 'locale' end,
    left(coalesce(x ->> 'app_version', ''), 64)
  from jsonb_array_elements(meta -> 'consents') x
  where x ->> 'type' in ('terms', 'privacy', 'health_consent') and coalesce(x ->> 'version', '') <> '';
  return new;
end;
$$;
revoke all on function public.handle_new_user_legal() from public, anon, authenticated;

drop trigger if exists on_auth_user_created_legal on auth.users;
create trigger on_auth_user_created_legal
  after insert on auth.users
  for each row execute function public.handle_new_user_legal();

-- 3. full account deletion (service role) ----------------------------------------
-- Deletes the user's rows in EVERY public table with a user_id column (so new
-- tables are covered automatically). The Edge Function then deletes the auth
-- user (auth.admin.deleteUser), which also cascades. Returns rows deleted.
create or replace function public.delete_user_account(p_user uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  t text;
  n integer;
  total integer := 0;
  jwt_role text := coalesce(
    nullif(current_setting('request.jwt.claim.role', true), ''),
    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role'
  );
begin
  if jwt_role is distinct from 'service_role' and session_user not in ('postgres', 'supabase_admin') then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_user is null then
    raise exception 'bad arguments' using errcode = '22023';
  end if;
  for t in
    select c.relname from pg_class c
    join pg_attribute a on a.attrelid = c.oid and a.attname = 'user_id' and not a.attisdropped
    where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p')
    order by c.relname
  loop
    execute format('delete from public.%I where user_id = $1', t) using p_user;
    get diagnostics n = row_count;
    total := total + n;
  end loop;
  return total;
end;
$$;
revoke all on function public.delete_user_account(uuid) from public, anon, authenticated;
grant execute on function public.delete_user_account(uuid) to service_role;

-- 4. delete_my_data(): every user table, keeps the login + consent log ----------
create or replace function public.delete_my_data()
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  t text;
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;
  for t in
    select c.relname from pg_class c
    join pg_attribute a on a.attrelid = c.oid and a.attname = 'user_id' and not a.attisdropped
    where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p')
      and c.relname not in ('consents', 'ai_usage')
    order by c.relname
  loop
    -- RLS (security invoker) guarantees only the caller's rows are touched.
    execute format('delete from public.%I where user_id = $1', t) using uid;
  end loop;
end;
$$;
revoke all on function public.delete_my_data() from public, anon;
grant execute on function public.delete_my_data() to authenticated;
