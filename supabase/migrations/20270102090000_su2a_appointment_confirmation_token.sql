-- SU-2a: add a confirmation token hash to appointments.
-- Only the SHA-256 hash of a random token is stored.
-- The raw token is never stored in the database.

alter table public.appointments
add column if not exists confirmation_token_hash text;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'appointments_confirmation_token_hash_format'
      and conrelid = 'public.appointments'::regclass
  ) then
    alter table public.appointments
    add constraint appointments_confirmation_token_hash_format
    check (
      confirmation_token_hash is null
      or confirmation_token_hash ~ '^[0-9a-f]{64}$'
    );
  end if;
end $$;

create unique index if not exists appointments_confirmation_token_hash_key
on public.appointments (confirmation_token_hash)
where confirmation_token_hash is not null;
