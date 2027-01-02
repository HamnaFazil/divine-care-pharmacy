-- Divine Care Pharmacy
-- TH-1a hardening: safe profile name, least-privilege grants, default privileges
-- Database and Integration Lead: Thamilini
--
-- Background:
-- 1. handle_new_user() must never insert a NULL or blank full_name.
--    It uses metadata full_name, then email, then the fallback 'Staff member'.
--    New profiles always start with status = 'inactive'.
-- 2. Existing objects have more grants than the Work Guide allows.
--    This migration revokes all grants on TH-1a objects, then grants only
--    the exact permissions in the Work Guide section 15.
-- 3. Default privileges change for role postgres only.
--    Supabase-managed defaults for supabase_admin are not changed.
-- 4. Earlier migrations are not edited.

-- =========================================
-- 1. SAFE handle_new_user()
-- =========================================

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
            nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
            nullif(btrim(new.email), ''),
            'Staff member'
        ),
        'inactive'
    );

    return new;
end;
$$;

-- =========================================
-- 2. REVOKE EXCESSIVE PRIVILEGES ON EXISTING OBJECTS
-- =========================================

revoke all on table public.profiles from public, anon, authenticated, service_role;
revoke all on table public.services from public, anon, authenticated, service_role;
revoke all on table public.appointments from public, anon, authenticated, service_role;
revoke all on table public.products from public, anon, authenticated, service_role;
revoke all on table public.stock_movements from public, anon, authenticated, service_role;
revoke all on table public.stock_levels from public, anon, authenticated, service_role;

revoke all on sequence public.appointment_ref_seq from public, anon, authenticated, service_role;

revoke all on function public.is_active_staff() from public, anon, authenticated, service_role;
revoke all on function public.handle_new_user() from public, anon, authenticated, service_role;

-- =========================================
-- 3. EXACT WORK GUIDE PERMISSIONS
-- =========================================

grant usage on schema public to anon, authenticated, service_role;

grant select on table public.services to anon, authenticated, service_role;

grant select on table public.profiles to authenticated;

grant select, update on table public.appointments to authenticated;

grant select, insert on table public.products to authenticated;
grant update on table public.products to authenticated;

grant select, insert on table public.stock_movements to authenticated;

grant select on table public.stock_levels to authenticated;

grant execute on function public.is_active_staff() to authenticated;

-- =========================================
-- 4. SERVICE ROLE ONLY FOR SU-2a SERVER ACTION
-- =========================================

grant select, insert on table public.appointments to service_role;

grant usage, select on sequence public.appointment_ref_seq to service_role;

-- =========================================
-- 5. DEFAULT PRIVILEGES FOR postgres ONLY
-- =========================================

alter default privileges for role postgres in schema public
    revoke all on tables from anon, authenticated, service_role;

alter default privileges for role postgres in schema public
    revoke all on sequences from anon, authenticated, service_role;

alter default privileges for role postgres in schema public
    revoke all on functions from public, anon, authenticated, service_role;
