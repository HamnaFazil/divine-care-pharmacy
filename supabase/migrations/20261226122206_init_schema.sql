-- Divine Care Pharmacy
-- Initial database schema
-- Database and Integration Lead: Thamilini
-- Enable UUID generation
create extension if not exists pgcrypto;

-- Create appointment reference sequence
create sequence if not exists public.appointment_ref_seq
start with 1
increment by 1;

-- =========================================
-- 1. PROFILES TABLE
-- =========================================

create table public.profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    full_name text not null,
    status text not null default 'active'
        check (status in ('active', 'inactive')),
    created_at timestamptz not null default now()
);

-- =========================================
-- 2. SERVICES TABLE
-- =========================================

create table public.services (
    id uuid primary key default gen_random_uuid(),
    slug text not null unique,
    name text not null,
    description text,
    duration_minutes integer not null check (duration_minutes > 0),
    mon_sat_open time,
    mon_sat_close time,
    sun_open time,
    sun_close time,
    sort_order integer not null default 0,
    is_active boolean not null default true
);

-- =========================================
-- 3. APPOINTMENTS TABLE
-- =========================================

create table public.appointments (
    id uuid primary key default gen_random_uuid(),
    reference text not null unique
        default ('DC-' || lpad(nextval('public.appointment_ref_seq')::text, 4, '0')),
    service_id uuid not null references public.services(id),
    appointment_date date not null,
    start_time time not null,
    customer_name text not null,
    customer_phone text not null,
    customer_email text,
    notes text,
    status text not null default 'pending'
        check (status in ('pending', 'confirmed', 'completed', 'cancelled')),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    updated_by uuid references public.profiles(id)
);

create unique index appointments_one_active_per_slot
on public.appointments(service_id, appointment_date, start_time)
where status in ('pending', 'confirmed');

create index appointments_date_status_idx
on public.appointments(appointment_date, status);
-- =========================================
-- 4. PRODUCTS TABLE
-- =========================================

create table public.products (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    generic_name text,
    category text not null
        check (category in (
            'Medicines',
            'Surgical Items',
            'Food Supplements',
            'Groceries',
            'Other'
        )),
    brand text,
    unit text not null,
    selling_price numeric(10,2) not null check (selling_price >= 0),
    cost_price numeric(10,2) not null check (cost_price >= 0),
    reorder_level integer not null default 0 check (reorder_level >= 0),
    supplier_name text,
    is_active boolean not null default true,
    created_at timestamptz not null default now()
);

-- =========================================
-- 5. STOCK MOVEMENTS TABLE
-- =========================================

create table public.stock_movements (
    id uuid primary key default gen_random_uuid(),
    product_id uuid not null references public.products(id),
    movement_type text not null
        check (movement_type in ('stock_in', 'stock_out', 'adjustment')),
    quantity_change integer not null check (quantity_change <> 0),
    reason text,
    reference text,
    created_by uuid references public.profiles(id),
    created_at timestamptz not null default now()
);

create index stock_movements_product_idx
on public.stock_movements(product_id);
-- =========================================
-- 6. STOCK LEVELS VIEW
-- =========================================

create or replace view public.stock_levels
with (security_invoker = true)
as
select
    p.id as product_id,
    p.name,
    p.generic_name,
    p.category,
    p.brand,
    p.unit,
    p.selling_price,
    p.cost_price,
    p.reorder_level,
    p.is_active,
    coalesce(sum(sm.quantity_change), 0)::bigint as current_stock
from public.products p
left join public.stock_movements sm
    on sm.product_id = p.id
group by p.id;
-- =========================================
-- 7. SECURITY FUNCTIONS
-- =========================================

-- Check whether the logged-in user is active staff
create or replace function public.is_active_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
    select exists (
        select 1
        from public.profiles
        where id = auth.uid()
        and status = 'active'
    );
$$;


-- =========================================
-- 8. NEW USER PROFILE TRIGGER
-- =========================================

-- Automatically create a staff profile when a user is created
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    insert into public.profiles (id, full_name)
    values (
        new.id,
        coalesce(
            new.raw_user_meta_data ->> 'full_name',
            new.email
        )
    );

    return new;
end;
$$;


-- Create trigger on Supabase Auth users
create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_user();
-- =========================================
-- 9. ENABLE ROW LEVEL SECURITY
-- =========================================

alter table public.profiles enable row level security;
alter table public.services enable row level security;
alter table public.appointments enable row level security;
alter table public.products enable row level security;
alter table public.stock_movements enable row level security;
-- =========================================
-- 10. PROFILES POLICIES
-- =========================================

create policy "profiles_read_self_or_staff"
on public.profiles
for select
to authenticated
using (
    id = auth.uid() or public.is_active_staff()
);


-- =========================================
-- 11. SERVICES POLICIES
-- =========================================

create policy "services_read_active"
on public.services
for select
to anon, authenticated
using (is_active = true);


-- =========================================
-- 12. APPOINTMENTS POLICIES
-- =========================================

create policy "appointments_staff_read"
on public.appointments
for select
to authenticated
using (public.is_active_staff());

create policy "appointments_staff_update"
on public.appointments
for update
to authenticated
using (public.is_active_staff())
with check (public.is_active_staff());


-- =========================================
-- 13. PRODUCTS POLICIES
-- =========================================

create policy "products_staff_read"
on public.products
for select
to authenticated
using (public.is_active_staff());

create policy "products_staff_insert"
on public.products
for insert
to authenticated
with check (public.is_active_staff());

create policy "products_staff_update"
on public.products
for update
to authenticated
using (public.is_active_staff())
with check (public.is_active_staff());


-- =========================================
-- 14. STOCK MOVEMENTS POLICIES
-- =========================================

create policy "stock_movements_staff_read"
on public.stock_movements
for select
to authenticated
using (public.is_active_staff());

create policy "stock_movements_staff_insert"
on public.stock_movements
for insert
to authenticated
with check (
    public.is_active_staff()
    and created_by = auth.uid()
);
-- =========================================
-- 15. DATABASE PERMISSIONS
-- =========================================

grant select on public.profiles to authenticated;

grant select on public.services to anon, authenticated;

grant select, update on public.appointments to authenticated;

grant select, insert, update on public.products to authenticated;

grant select, insert on public.stock_movements to authenticated;

grant select on public.stock_levels to authenticated;

grant execute on function public.is_active_staff() to authenticated;
