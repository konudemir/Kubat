-- Part 3: premium flag. Flipped manually in the Supabase dashboard / SQL editor
-- (no payments yet). The ai-meal Edge Function checks it server-side.
alter table public.profiles
  add column if not exists is_premium boolean not null default false;

-- The app upserts full profile rows. Requests from app users (roles
-- authenticated/anon) can never change is_premium: inserts start at false and
-- updates keep the stored value. Dashboard / SQL editor (postgres,
-- service_role, supabase_admin) can set it.
create or replace function public.protect_profile_premium()
returns trigger
language plpgsql
as $$
begin
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'INSERT' then
      new.is_premium := false;
    else
      new.is_premium := old.is_premium;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_premium on public.profiles;
create trigger profiles_protect_premium
  before insert or update on public.profiles
  for each row execute function public.protect_profile_premium();
