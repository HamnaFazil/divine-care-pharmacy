-- Divine Care Pharmacy
-- TH-1a follow-up: booking grants, stock_levels alignment and stock sign rules
-- Database and Integration Lead: Thamilini
--
-- Background:
-- 1. New profiles start inactive; that rule lives in
--    20270101090000_profiles_inactive_default.sql. This migration does not
--    change any existing profile row.
-- 2. SU-2a creates appointments from a server action through the server-only
--    service-role client. Only the service role gets INSERT on appointments.
--    anon and authenticated keep no INSERT permission and no INSERT policy.
-- 3. The stock_levels view is aligned with the Work Guide, including
--    supplier_name and an integer current_stock.
-- 4. Stock movements must use the sign that matches the movement type.

-- 1. Schema access (Work Guide section 15)
grant usage on schema public to anon, authenticated, service_role;

-- 2. Minimum permissions needed by Suwetha's SU-2a server action
--    INSERT ... SELECT reference needs SELECT, and the default reference
--    value calls nextval() on appointment_ref_seq.
grant select, insert on table public.appointments to service_role;
grant select on table public.services to service_role;
grant usage, select on sequence public.appointment_ref_seq to service_role;

-- 3. Align stock_levels with the Work Guide
drop view if exists public.stock_levels;

create view public.stock_levels
with (security_invoker = true)
as
select
    p.id as product_id,
    p.name,
    p.category,
    p.unit,
    p.reorder_level,
    p.supplier_name,
    p.is_active,
    coalesce(sum(m.quantity_change), 0)::integer as current_stock
from public.products p
left join public.stock_movements m
    on m.product_id = p.id
group by p.id;

grant select on table public.stock_levels to authenticated;

-- 4. Stock movement quantity must match the movement type
alter table public.stock_movements
drop constraint if exists stock_movements_quantity_sign_check;

alter table public.stock_movements
add constraint stock_movements_quantity_sign_check
check (
    (movement_type = 'stock_in' and quantity_change > 0)
    or (movement_type = 'stock_out' and quantity_change < 0)
    or (movement_type = 'adjustment' and quantity_change <> 0)
);
