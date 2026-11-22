-- RLS isolation: user A can never read, change, delete or create user B's rows,
-- anon can touch nothing, and the catalog follows the security rules
-- (CLAUDE.md "Security & legal rules"). Runs on every user table automatically,
-- so a new table without RLS/policies/fixture makes this test fail.
\set ON_ERROR_STOP 1
\ir fixtures.inc.sql

-- Run one statement as a user (null = anon). Returns 'ok:<rows>' or 'err:<sqlstate>'.
create or replace function pg_temp.kubat_try(u uuid, stmt text, arg jsonb default null) returns text
language plpgsql as $$
declare
  n bigint;
begin
  begin
    perform pg_temp.kubat_act_as(u);
    execute stmt using arg;
    get diagnostics n = row_count;
    execute 'reset role';
    return 'ok:' || n;
  exception when others then
    return 'err:' || sqlstate;
  end;
end;
$$;

-- Expected policies per table (default: all four, own rows only).
create temp table expected_policies (tbl text primary key, cmds text[]) on commit preserve rows;
insert into expected_policies values
  ('ai_usage', array['SELECT']),           -- server-written counter (ai-meal rate limit)
  ('consents', array['INSERT', 'SELECT']); -- append-only consent log

do $$
declare
  a uuid := '00000000-0000-0000-0000-00000000000a';
  b uuid := '00000000-0000-0000-0000-00000000000b';
begin
  perform pg_temp.kubat_test_seed(a);
  perform pg_temp.kubat_test_seed(b);
end;
$$;

-- 1. Catalog rules ---------------------------------------------------------------
do $$
declare
  r record;
  cmds text[];
  want text[];
begin
  -- RLS on every table in public (user data or not).
  for r in select relname from pg_class where relnamespace = 'public'::regnamespace and relkind in ('r', 'p') and not relrowsecurity loop
    raise exception 'RLS is not enabled on public.%', r.relname;
  end loop;

  -- anon: no privilege on any table, sequence or function in public.
  for r in select relname from pg_class where relnamespace = 'public'::regnamespace and relkind in ('r', 'p', 'v', 'm', 'f')
    and has_table_privilege('anon', oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') loop
    raise exception 'anon has a privilege on public.%', r.relname;
  end loop;
  for r in select p.oid::regprocedure::text as fn from pg_proc p where p.pronamespace = 'public'::regnamespace
    and has_function_privilege('anon', p.oid, 'EXECUTE') loop
    raise exception 'anon can execute %', r.fn;
  end loop;

  -- Views must not bypass RLS (none exist today).
  for r in select c.relname from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind in ('v', 'm')
    and not coalesce('security_invoker=true' = any (c.reloptions), false) loop
    raise exception 'view public.% is not security_invoker', r.relname;
  end loop;

  -- Every function has a fixed search_path; SECURITY DEFINER ones are never executable by authenticated
  -- (they are server-only: the service role or a trigger).
  for r in select p.oid::regprocedure::text as fn, p.prosecdef, p.proconfig, p.proname from pg_proc p where p.pronamespace = 'public'::regnamespace loop
    if not coalesce(exists (select 1 from unnest(r.proconfig) x where x like 'search_path=%'), false) then
      raise exception 'function % has no fixed search_path', r.fn;
    end if;
    if r.prosecdef and has_function_privilege('authenticated', r.fn::regprocedure, 'EXECUTE') then
      raise exception 'SECURITY DEFINER function % is executable by authenticated', r.fn;
    end if;
  end loop;

  -- Every user table: user_id NOT NULL + FK to auth.users ON DELETE CASCADE, and the expected own-rows policies.
  for r in select t as tbl from pg_temp.kubat_user_tables() t loop
    if not exists (
      select 1 from pg_attribute where attrelid = ('public.' || r.tbl)::regclass and attname = 'user_id' and attnotnull
    ) then
      raise exception '%.user_id is nullable', r.tbl;
    end if;
    if not exists (
      select 1 from pg_constraint c
      join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any (c.conkey) and a.attname = 'user_id'
      where c.conrelid = ('public.' || r.tbl)::regclass and c.contype = 'f' and c.confrelid = 'auth.users'::regclass
        and c.confdeltype = 'c' and array_length(c.conkey, 1) = 1
    ) then
      raise exception '%.user_id has no ON DELETE CASCADE FK to auth.users', r.tbl;
    end if;

    select array_agg(cmd order by cmd) into cmds from pg_policies where schemaname = 'public' and tablename = r.tbl;
    select coalesce((select e.cmds from expected_policies e where e.tbl = r.tbl), array['DELETE', 'INSERT', 'SELECT', 'UPDATE']) into want;
    if cmds is distinct from want then
      raise exception 'policies on %: got %, want % (one per command)', r.tbl, cmds, want;
    end if;
  end loop;

  -- Every policy: only for authenticated, and pinned to the caller's own rows.
  for r in select tablename, policyname, roles, cmd, qual, with_check from pg_policies where schemaname = 'public' loop
    if r.roles <> array['authenticated']::name[] then
      raise exception 'policy %.% applies to % (must be authenticated only)', r.tablename, r.policyname, r.roles;
    end if;
    if r.cmd in ('SELECT', 'UPDATE', 'DELETE') and coalesce(r.qual, '') !~ 'user_id = \( SELECT auth\.uid\(\)' then
      raise exception 'policy %.% USING is not user_id = auth.uid(): %', r.tablename, r.policyname, r.qual;
    end if;
    if r.cmd in ('INSERT', 'UPDATE') and coalesce(r.with_check, '') !~ 'user_id = \( SELECT auth\.uid\(\)' then
      raise exception 'policy %.% WITH CHECK is not user_id = auth.uid(): %', r.tablename, r.policyname, r.with_check;
    end if;
  end loop;
end;
$$;

-- 2. Behaviour: A vs B, and anon, on every user table ------------------------------
do $$
declare
  a uuid := '00000000-0000-0000-0000-00000000000a';
  b uuid := '00000000-0000-0000-0000-00000000000b';
  t text;
  brow jsonb;
  res text;
  before_b bigint;
  after_b bigint;
  checked int := 0;
begin
  for t in select * from pg_temp.kubat_user_tables() loop
    execute format('select to_jsonb(x) from public.%I x where user_id = $1 limit 1', t) into brow using b;
    if brow is null then
      raise exception 'no fixture row for table % — add one to supabase/tests/fixtures.inc.sql', t;
    end if;
    execute format('select count(*) from public.%I where user_id = $1', t) into before_b using b;

    -- read
    res := pg_temp.kubat_try(a, format('select 1 from public.%I where user_id = %L', t, b));
    if res not in ('ok:0') and res not like 'err:%' then raise exception '%: A can read B rows (%)', t, res; end if;
    res := pg_temp.kubat_try(a, format('select 1 from public.%I where user_id = %L', t, a));
    if res = 'ok:0' or res like 'err:%' then raise exception '%: A cannot read own rows (%)', t, res; end if;

    -- update / delete B rows
    res := pg_temp.kubat_try(a, format('update public.%I set user_id = user_id where user_id = %L', t, b));
    if res <> 'ok:0' and res not like 'err:%' then raise exception '%: A can update B rows (%)', t, res; end if;
    res := pg_temp.kubat_try(a, format('delete from public.%I where user_id = %L', t, b));
    if res <> 'ok:0' and res not like 'err:%' then raise exception '%: A can delete B rows (%)', t, res; end if;

    -- insert a row owned by B
    res := pg_temp.kubat_try(a, format('insert into public.%I select * from jsonb_populate_record(null::public.%I, $1)', t, t),
      case when t = 'profiles' then brow else jsonb_set(brow, '{id}', to_jsonb(gen_random_uuid())) end);
    if res not like 'err:%' then raise exception '%: A can insert a row for B (%)', t, res; end if;

    -- hand own row over to B
    res := pg_temp.kubat_try(a, format('update public.%I set user_id = %L where user_id = %L', t, b, a));
    if res not like 'err:%' and res <> 'ok:0' then raise exception '%: A can move own rows to B (%)', t, res; end if;

    -- anon: nothing at all
    res := pg_temp.kubat_try(null, format('select 1 from public.%I', t));
    if res not like 'err:%' then raise exception '%: anon can select (%)', t, res; end if;
    res := pg_temp.kubat_try(null, format('insert into public.%I select * from jsonb_populate_record(null::public.%I, $1)', t, t), brow);
    if res not like 'err:%' then raise exception '%: anon can insert (%)', t, res; end if;
    res := pg_temp.kubat_try(null, format('delete from public.%I', t));
    if res not like 'err:%' then raise exception '%: anon can delete (%)', t, res; end if;

    execute format('select count(*) from public.%I where user_id = $1', t) into after_b using b;
    if after_b <> before_b then raise exception '%: B rows changed (% -> %)', t, before_b, after_b; end if;
    checked := checked + 1;
  end loop;
  raise notice 'RLS isolation OK on % tables', checked;
end;
$$;

-- 3. A child row can't point at another user's parent -------------------------------
do $$
declare
  a uuid := '00000000-0000-0000-0000-00000000000a';
  b uuid := '00000000-0000-0000-0000-00000000000b';
  probe record;
  bparent uuid;
  arow jsonb;
  res text;
begin
  for probe in select * from (values
    ('template_exercises', 'template_id', 'workout_templates'),
    ('workouts', 'template_id', 'workout_templates'),
    ('workout_exercises', 'workout_id', 'workouts'),
    ('sets', 'workout_id', 'workouts'),
    ('sets', 'workout_exercise_id', 'workout_exercises'),
    ('saved_meal_items', 'saved_meal_id', 'saved_meals'),
    ('meal_entry_items', 'meal_entry_id', 'meal_entries')
  ) v(child, col, parent) loop
    execute format('select id from public.%I where user_id = $1 limit 1', probe.parent) into bparent using b;
    execute format('select to_jsonb(x) from public.%I x where user_id = $1 limit 1', probe.child) into arow using a;
    arow := jsonb_set(jsonb_set(arow, '{id}', to_jsonb(gen_random_uuid())), array[probe.col], to_jsonb(bparent));
    res := pg_temp.kubat_try(a, format('insert into public.%I select * from jsonb_populate_record(null::public.%I, $1)', probe.child, probe.child), arow);
    if res not like 'err:%' then
      raise exception '%.% can reference another user''s % (%)', probe.child, probe.col, probe.parent, res;
    end if;
    -- and the same row pointing at A's own parent works (the probe itself is valid)
    execute format('select id from public.%I where user_id = $1 limit 1', probe.parent) into bparent using a;
    arow := jsonb_set(jsonb_set(arow, '{id}', to_jsonb(gen_random_uuid())), array[probe.col], to_jsonb(bparent));
    res := pg_temp.kubat_try(a, format('insert into public.%I select * from jsonb_populate_record(null::public.%I, $1)', probe.child, probe.child), arow);
    if res not like 'ok:%' then raise exception 'own-parent insert into % failed (%)', probe.child, res; end if;
  end loop;
  raise notice 'cross-account references blocked';
end;
$$;

-- 4. Server-only functions ------------------------------------------------------------
do $$
declare
  a uuid := '00000000-0000-0000-0000-00000000000a';
  res text;
begin
  res := pg_temp.kubat_try(a, format('select public.ai_usage_take(%L, 30, 1000)', a));
  if res not like 'err:%' then raise exception 'authenticated can call ai_usage_take (%)', res; end if;
  res := pg_temp.kubat_try(a, format('select public.delete_user_account(%L)', a));
  if res not like 'err:%' then raise exception 'authenticated can call delete_user_account (%)', res; end if;
  res := pg_temp.kubat_try(null, 'select public.delete_my_data()');
  if res not like 'err:%' then raise exception 'anon can call delete_my_data (%)', res; end if;
end;
$$;

-- 5. ai_usage_take: per-user limit and global cap --------------------------------------
do $$
declare
  a uuid := '00000000-0000-0000-0000-00000000000a';
  b uuid := '00000000-0000-0000-0000-00000000000b';
  r text;
  i int;
begin
  delete from public.ai_usage;
  for i in 1..3 loop
    r := public.ai_usage_take(a, 3, 5);
    if r <> 'ok' then raise exception 'take % for A: %', i, r; end if;
  end loop;
  r := public.ai_usage_take(a, 3, 5);
  if r <> 'user_limit' then raise exception 'A over its limit got %', r; end if;
  r := public.ai_usage_take(b, 3, 5);
  if r <> 'ok' then raise exception 'B first take got %', r; end if;
  r := public.ai_usage_take(b, 3, 5);
  if r <> 'ok' then raise exception 'B second take got %', r; end if;
  r := public.ai_usage_take(b, 3, 5);
  if r <> 'global_limit' then raise exception 'global cap not applied: %', r; end if;
  raise notice 'ai_usage limits OK';
end;
$$;
