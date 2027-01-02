-- Divine Care Pharmacy
-- TH-1a review corrections: appointment validation, overlap guard,
-- non-negative stock guard and updated_at trigger
-- Database and Integration Lead: Thamilini
--
-- Background:
-- 1. Bookings must follow the same rules as Suwetha's SU-2a slot logic:
--    Asia/Colombo date and time, today to 30 days ahead, the Mon-Sat or
--    Sunday opening window, slot start aligned to the service duration,
--    the visit ends by closing time, and a 30-minute lead time today.
-- 2. Active appointments (pending, confirmed) must not overlap. A
--    transaction-scoped advisory lock per service and date serializes
--    concurrent writes before the overlap query runs.
-- 3. Stock cannot go below zero. Product rows are locked in a consistent
--    order so concurrent stock movements see each other.
-- 4. appointments.updated_at is always set by the database on update.
--
-- No RLS policy, table grant or existing column changes.
-- Earlier migrations are not edited.

-- =========================================
-- 1. APPOINTMENT VALIDATION AND OVERLAP GUARD
-- =========================================

create or replace function public.validate_appointment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
    -- Asia/Colombo is UTC+05:30 all year (no daylight saving).
    v_now timestamp without time zone := now() at time zone 'Asia/Colombo';
    v_today date := v_now::date;
    v_now_minutes numeric :=
        extract(hour from v_now)::int * 60 + extract(minute from v_now)::int;

    v_duration integer;
    v_open time;
    v_close time;
    v_is_sunday boolean;
    v_open_minutes numeric;
    v_close_minutes numeric;
    v_start_minutes numeric;
    v_end_minutes numeric;

    v_service public.services%rowtype;
    v_check_booking boolean := false;
begin
    -- Validate new bookings, changed slot fields, and reactivated rows.
    -- A status-only change on an old appointment (for example pending to
    -- completed) must still work after its date has passed.
    if tg_op = 'INSERT' then
        v_check_booking := true;
    elsif
        new.service_id is distinct from old.service_id
        or new.appointment_date is distinct from old.appointment_date
        or new.start_time is distinct from old.start_time
        or (
            new.status in ('pending', 'confirmed')
            and old.status not in ('pending', 'confirmed')
        )
    then
        v_check_booking := true;
    end if;

    -- Load the service and slot times when full validation runs, or when the
    -- row is active and the overlap check will run. This gives the overlap
    -- check a valid duration, start and end even for a status-only update
    -- on an old appointment that does not revalidate the booking date.
    if v_check_booking or new.status in ('pending', 'confirmed') then
        -- Lock the service row with FOR SHARE. An admin change to the
        -- opening hours or duration waits for this booking to finish.
        -- A booking waits for an admin change and then reads the new values.
        select *
        into v_service
        from public.services
        where id = new.service_id
        for share;

        if not found then
            raise exception 'Service not found.'
                using errcode = '23503';
        end if;

        v_duration := v_service.duration_minutes;
        v_start_minutes := extract(epoch from new.start_time) / 60;
        v_end_minutes := v_start_minutes + v_duration;
    end if;

    if v_check_booking then
        if not v_service.is_active then
            raise exception 'This service is not active.'
                using errcode = '23514';
        end if;

        if new.appointment_date < v_today then
            raise exception 'Appointment date cannot be in the past.'
                using errcode = '23514';
        end if;

        if new.appointment_date > v_today + 30 then
            raise exception 'Appointment date must be within 30 days from today.'
                using errcode = '23514';
        end if;

        v_is_sunday := extract(dow from new.appointment_date)::int = 0;
        if v_is_sunday then
            v_open := v_service.sun_open;
            v_close := v_service.sun_close;
        else
            v_open := v_service.mon_sat_open;
            v_close := v_service.mon_sat_close;
        end if;

        if v_open is null or v_close is null then
            raise exception 'The service is closed on this day.'
                using errcode = '23514';
        end if;

        if v_close <= v_open then
            raise exception 'The service opening hours are not valid.'
                using errcode = '23514';
        end if;

        -- Times must be whole minutes, like the HH:MM values the app sends.
        if extract(second from new.start_time) <> 0 then
            raise exception 'Appointment start time must be a whole minute.'
                using errcode = '23514';
        end if;

        v_open_minutes := extract(epoch from v_open) / 60;
        v_close_minutes := extract(epoch from v_close) / 60;

        if v_start_minutes < v_open_minutes then
            raise exception 'Appointment start time is before the service opens.'
                using errcode = '23514';
        end if;

        if v_end_minutes > v_close_minutes then
            raise exception 'Appointment must end by the service closing time.'
                using errcode = '23514';
        end if;

        -- Slots start at the opening time and step by the service duration.
        if mod(v_start_minutes - v_open_minutes, v_duration) <> 0 then
            raise exception 'Appointment start time must match an available slot.'
                using errcode = '23514';
        end if;

        -- On today's date, a slot must start at least 30 minutes from now.
        if new.appointment_date = v_today
            and v_start_minutes < v_now_minutes + 30
        then
            raise exception 'Appointment time must be at least 30 minutes from now.'
                using errcode = '23514';
        end if;
    end if;

    -- Only active bookings can overlap.
    if new.status in ('pending', 'confirmed') then
        -- Serialize active bookings for this service and date. The lock is
        -- held until the transaction ends. The query below runs after the
        -- lock, so under READ COMMITTED (the API default) it sees rows that
        -- committed while this transaction waited.
        perform pg_advisory_xact_lock(
            hashtextextended(
                new.service_id::text || ':' || new.appointment_date::text,
                0
            )
        );

        if exists (
            select 1
            from public.appointments existing
            where existing.service_id = new.service_id
              and existing.appointment_date = new.appointment_date
              and existing.status in ('pending', 'confirmed')
              and existing.id <> new.id
              and extract(epoch from existing.start_time) / 60
                  < v_end_minutes
              and v_start_minutes
                  < extract(epoch from existing.start_time) / 60 + v_duration
        ) then
            -- Same error code as the unique slot index, so Suwetha's SU-2a
            -- action shows its "time was just booked" message.
            raise exception 'That time overlaps another active appointment.'
                using errcode = '23505';
        end if;
    end if;

    return new;
end;
$$;

create trigger appointments_validate_booking
before insert or update on public.appointments
for each row
execute function public.validate_appointment();

-- =========================================
-- 2. APPOINTMENTS updated_at TRIGGER
-- =========================================

create or replace function public.set_appointments_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
    new.updated_at := now();
    return new;
end;
$$;

create trigger appointments_set_updated_at
before update on public.appointments
for each row
execute function public.set_appointments_updated_at();

-- =========================================
-- 3. NON-NEGATIVE STOCK GUARD
-- =========================================

create or replace function public.enforce_non_negative_stock()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
    v_total bigint;
begin
    if tg_op = 'INSERT' then
        perform 1
        from public.products
        where id = new.product_id
        for update;

        select coalesce(sum(quantity_change), 0)
        into v_total
        from public.stock_movements
        where product_id = new.product_id;

        if v_total + new.quantity_change < 0 then
            raise exception 'Stock movement would make stock negative for this product.'
                using errcode = '23514';
        end if;

        return new;
    end if;

    if tg_op = 'UPDATE' then
        if new.product_id = old.product_id then
            perform 1
            from public.products
            where id = new.product_id
            for update;

            select coalesce(sum(quantity_change), 0)
            into v_total
            from public.stock_movements
            where product_id = new.product_id
              and id <> old.id;

            if v_total + new.quantity_change < 0 then
                raise exception 'Stock movement would make stock negative for this product.'
                    using errcode = '23514';
            end if;
        else
            -- Product changed. Lock both product rows in id order so two
            -- concurrent updates cannot deadlock.
            perform 1
            from public.products
            where id in (old.product_id, new.product_id)
            order by id
            for update;

            -- Old product must stay non-negative without this row.
            select coalesce(sum(quantity_change), 0)
            into v_total
            from public.stock_movements
            where product_id = old.product_id
              and id <> old.id;

            if v_total < 0 then
                raise exception 'Stock movement would make stock negative for this product.'
                    using errcode = '23514';
            end if;

            -- New product must stay non-negative with this row.
            select coalesce(sum(quantity_change), 0)
            into v_total
            from public.stock_movements
            where product_id = new.product_id
              and id <> old.id;

            if v_total + new.quantity_change < 0 then
                raise exception 'Stock movement would make stock negative for this product.'
                    using errcode = '23514';
            end if;
        end if;

        return new;
    end if;

    if tg_op = 'DELETE' then
        perform 1
        from public.products
        where id = old.product_id
        for update;

        select coalesce(sum(quantity_change), 0)
        into v_total
        from public.stock_movements
        where product_id = old.product_id
          and id <> old.id;

        if v_total < 0 then
            raise exception 'Stock movement would make stock negative for this product.'
                using errcode = '23514';
        end if;

        return old;
    end if;

    return null;
end;
$$;

create trigger stock_movements_non_negative
before insert or update or delete on public.stock_movements
for each row
execute function public.enforce_non_negative_stock();

-- =========================================
-- 4. FUNCTION PRIVILEGES
-- =========================================
-- Trigger functions are called only by their triggers. Direct RPC calls are
-- not needed, so no role gets execute permission.

revoke all on function public.validate_appointment()
    from public, anon, authenticated, service_role;
revoke all on function public.set_appointments_updated_at()
    from public, anon, authenticated, service_role;
revoke all on function public.enforce_non_negative_stock()
    from public, anon, authenticated, service_role;
