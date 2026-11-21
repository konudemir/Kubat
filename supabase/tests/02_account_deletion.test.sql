-- Deletion completeness: after "Delete account" no row of the user remains in
-- ANY public table (checked over the catalog, so new tables are covered), and
-- other users are untouched. Also covers "Delete all data, keep the account".
\set ON_ERROR_STOP 1
\ir fixtures.inc.sql

create or replace function pg_temp.kubat_rows_of(u uuid) returns bigint
language plpgsql as $$
declare
  t text;
  n bigint;
  total bigint := 0;
begin
  for t in select * from pg_temp.kubat_user_tables() loop
    execute format('select count(*) from public.%I where user_id = $1', t) into n using u;
    total := total + n;
  end loop;
  return total;
end;
$$;

do $$
declare
  a uuid := '00000000-0000-0000-0000-0000000000a1';
  b uuid := '00000000-0000-0000-0000-0000000000b1';
  b_before bigint;
  deleted integer;
  t text;
  n bigint;
begin
  perform pg_temp.kubat_test_seed(a);
  perform pg_temp.kubat_test_seed(b);
  b_before := pg_temp.kubat_rows_of(b);

  -- "Delete all data" (keeps the login): as user A, via RLS.
  perform set_config('request.jwt.claim.sub', a::text, true);
  set local role authenticated;
  perform public.delete_my_data();
  reset role;
  for t in select * from pg_temp.kubat_user_tables() loop
    execute format('select count(*) from public.%I where user_id = $1', t) into n using a;
    if t in ('consents', 'ai_usage') then
      if n = 0 then raise exception 'delete_my_data removed the % log (it belongs to the account)', t; end if;
    elsif n <> 0 then
      raise exception 'delete_my_data left % row(s) in %', n, t;
    end if;
  end loop;
  if not exists (select 1 from auth.users where id = a) then raise exception 'delete_my_data removed the login'; end if;

  -- "Delete account": the Edge Function calls delete_user_account (service role), then deletes the auth user.
  perform set_config('request.jwt.claim.role', 'service_role', true);
  set local role service_role;
  deleted := public.delete_user_account(a);
  reset role;
  if pg_temp.kubat_rows_of(a) <> 0 then raise exception 'delete_user_account left rows behind'; end if;
  delete from auth.users where id = a; -- what auth.admin.deleteUser does
  if pg_temp.kubat_rows_of(a) <> 0 then raise exception 'rows remain after deleting the auth user'; end if;

  -- Deleting only the auth user (any path) must also leave nothing behind (ON DELETE CASCADE everywhere).
  perform pg_temp.kubat_test_seed(a);
  delete from auth.users where id = a;
  if pg_temp.kubat_rows_of(a) <> 0 then raise exception 'auth user delete did not cascade to every table'; end if;

  if pg_temp.kubat_rows_of(b) <> b_before then raise exception 'another user''s rows changed'; end if;
  raise notice 'account deletion leaves no rows (% deleted by the function)', deleted;
end;
$$;
