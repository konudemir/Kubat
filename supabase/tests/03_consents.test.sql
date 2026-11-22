-- Consents: sign-up requires the consents and 18+, rows are append-only and
-- carry server time; re-acceptance of a new version is a new row.
\set ON_ERROR_STOP 1
\ir fixtures.inc.sql

do $$
declare
  u uuid := '00000000-0000-0000-0000-0000000000c1';
  v uuid := '00000000-0000-0000-0000-0000000000c2';
  ok boolean;
  n int;
  res text;
begin
  delete from auth.users where id in (u, v);

  -- Missing health consent → account is not created.
  begin
    insert into auth.users (id, email, raw_user_meta_data) values (u, 'x@test.invalid', pg_temp.kubat_signup_meta(1990, false));
    raise exception 'sign-up without health consent was accepted';
  exception when invalid_parameter_value then null;
  end;
  -- Under 18 → refused. No birth year → refused.
  begin
    insert into auth.users (id, email, raw_user_meta_data) values (u, 'x@test.invalid', pg_temp.kubat_signup_meta(extract(year from now())::int - 17));
    raise exception 'sign-up under 18 was accepted';
  exception when invalid_parameter_value then null;
  end;
  begin
    insert into auth.users (id, email, raw_user_meta_data) values (u, 'x@test.invalid', '{}'::jsonb);
    raise exception 'sign-up without birth year was accepted';
  exception when invalid_parameter_value then null;
  end;

  -- Without the optional privacy tick the account is still created (only (a) + (c) are required).
  insert into auth.users (id, email, raw_user_meta_data)
    values (v, 'y@test.invalid', pg_temp.kubat_signup_meta(1990) #- '{consents,1}');
  if exists (select 1 from public.consents where user_id = v and type = 'privacy') then raise exception 'privacy recorded without the tick'; end if;
  delete from auth.users where id = v;

  -- Valid sign-up → three consent rows with versions, locale and app version.
  insert into auth.users (id, email, raw_user_meta_data) values (u, 'x@test.invalid', pg_temp.kubat_signup_meta(1990));
  select count(*) into n from public.consents where user_id = u and document_version = 'v1' and locale = 'en' and app_version = 'test';
  if n <> 3 then raise exception 'expected 3 consent rows from sign-up, got %', n; end if;

  -- As the user: insert works (new version / withdrawal), created_at is forced to server time.
  perform set_config('request.jwt.claim.sub', u::text, true);
  set local role authenticated;
  insert into public.consents (type, action, document_version, app_version, created_at)
    values ('health_consent', 'withdrawn', 'v1', 'test', '2000-01-01');
  insert into public.consents (type, action, document_version, app_version) values ('terms', 'accepted', 'v2', 'test');
  select created_at > now() - interval '1 minute' into ok from public.consents where action = 'withdrawn';
  if not ok then raise exception 'client could backdate a consent'; end if;

  -- Append-only: no update, no delete.
  begin
    update public.consents set document_version = 'hacked';
    raise exception 'consents can be updated';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from public.consents;
    raise exception 'consents can be deleted';
  exception when insufficient_privilege then null;
  end;
  -- Invalid combinations are rejected.
  begin
    insert into public.consents (type, action, document_version) values ('terms', 'withdrawn', 'v2');
    raise exception 'terms can be "withdrawn" (not a valid action)';
  exception when check_violation then null;
  end;
  reset role;

  select count(*) into n from public.consents where user_id = u;
  if n <> 5 then raise exception 'expected 5 consent rows, got %', n; end if;
  delete from auth.users where id = u;
  raise notice 'consents OK';
end;
$$;
