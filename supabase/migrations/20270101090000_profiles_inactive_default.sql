-- Divine Care Pharmacy
-- Profile activation security fix
-- Database and Integration Lead: Thamilini
--
-- New Auth users must not get staff access automatically.
-- New profiles start as inactive. Only the dashboard (postgres role)
-- can activate authorized staff. The service role has no profiles
-- privileges after the later grant hardening migration.
-- Existing profiles are not changed by this migration.
-- Appointment permissions are not changed.

-- 1. New profiles start as inactive by default
alter table public.profiles
alter column status set default 'inactive';

-- 2. Explicitly insert new profiles with inactive status
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    insert into public.profiles (id, full_name, status)
    values (
        new.id,
        coalesce(
            new.raw_user_meta_data ->> 'full_name',
            new.email
        ),
        'inactive'
    );

    return new;
end;
$$;
