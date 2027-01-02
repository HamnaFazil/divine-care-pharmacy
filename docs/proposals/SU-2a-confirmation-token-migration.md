# SU-2a confirmation token migration proposal

**Status: AWAITING APPROVAL — NOT APPLIED. Do not run this SQL yet.**

Owner: Suwetha (SU-2a). Reviewers: Hamna and Thamilini (database owner).

This file is a review document. It is not in `supabase/migrations/`.

## Why this change is needed

Booking references are sequential (`DC-0001`, `DC-0002`, ...). A confirmation
page that loads details by reference alone lets anyone guess a reference and
see someone else's booking.

The approved approach is a random confirmation token:

- The server creates a 32-byte random token for each new booking.
- The server stores only the SHA-256 hash of the token (64 lowercase hex
  characters).
- The raw token goes only into the customer's confirmation link.
- The confirmation page must send the reference and the token. The server
  hashes the token and looks up the row by reference **and** token hash.
- The reference alone never returns booking details.

The existing sequential reference stays for display and phone support.

## Proposed SQL (do not apply yet)

Target branch: Thamilini's database branch (`feature/TH-1a-database` or
`develop` after TH-1a merges). Suggested file name:
`supabase/migrations/<timestamp>_su2a_appointment_confirmation_token.sql`.

```sql
-- SU-2a: add a confirmation token hash to appointments.
-- The public site stores only the SHA-256 hash of a random token.
-- The raw token is never stored in the database.

alter table public.appointments
add column if not exists confirmation_token_hash text;

alter table public.appointments
add constraint appointments_confirmation_token_hash_format
check (
    confirmation_token_hash is null
    or confirmation_token_hash ~ '^[0-9a-f]{64}$'
);

-- One hash belongs to at most one booking. Older rows have null and stay valid.
create unique index if not exists appointments_confirmation_token_hash_key
on public.appointments (confirmation_token_hash)
where confirmation_token_hash is not null;
```

## Details

### Migration execution

- Run this migration **once** through the normal migration process (the
  approved Supabase migration workflow for the shared database).
- The `ADD COLUMN IF NOT EXISTS` and `CREATE UNIQUE INDEX IF NOT EXISTS`
  statements are safe to repeat.
- PostgreSQL does **not** support `IF NOT EXISTS` on `ADD CONSTRAINT`. If the
  migration is run again after it has already succeeded, the
  `appointments_confirmation_token_hash_format` statement fails because the
  constraint already exists.
- Therefore this migration is **not fully idempotent**. Do not re-run it
  blindly. Check the column and constraint first if a re-run is ever needed.

### New column and data type

- Column: `public.appointments.confirmation_token_hash`
- Type: `text`
- Nullable: yes, so existing bookings without a token stay valid.
- Format check: 64 lowercase hex characters (SHA-256 output).
- The raw token is never stored. It is 43 characters of base64url from 32
  random bytes.

### Uniqueness

A partial unique index on `confirmation_token_hash` where the value is not
null. This keeps existing null rows valid and prevents two bookings from
sharing a token hash.

### Security and RLS

- `appointments` already has row level security enabled.
- Current policies allow active staff to read and update appointments, and
  grant `select, update` on `appointments` to `authenticated`.
- `anon` and `authenticated` have no read access for public confirmation, and
  this proposal adds none. The public confirmation must stay server-side
  through the service-role client (`createAdminClient()`), never a browser
  query.
- `service_role` already has `select, insert` on `appointments` from
  `20270101093000_th1a_booking_grants_and_stock_rules.sql`. Those table-level
  grants cover the new column, so no new grant is needed.
- The token hash is not secret like a password, but treat it as internal. It
  is never returned by the app or placed in a URL. The URL carries only the
  raw token, the reference, and no customer personal data.
- Staff can read the hash column through their existing read access. The hash
  alone cannot be used to open the confirmation page, because the page needs
  the raw token.

### Token in the confirmation URL

- After a successful booking, the customer is redirected to
  `/book/done?ref=<reference>&token=<raw token>`.
- The URL includes the booking reference and the **raw confirmation token**.
  The URL must not include any customer personal data, such as name, phone
  or email.
- The SHA-256 token hash must **never** be placed in the URL.
- The SHA-256 token hash must **never** be returned to the browser, in a
  page response, in an API response or in any other public output.
- The server action hashes the raw token from the URL on the server. It
  looks up the booking by reference **and** hash. The reference alone never
  returns booking details.
- Because the raw token is in the URL, the confirmation page must apply the
  protections listed below.

### Confirmation page protections

The confirmation page (`/book/done`, SU-2b) must do all of these:

- Send the response header `Referrer-Policy: no-referrer`. This stops the
  confirmation URL from leaking through the `Referer` header.
- Send the response header `Cache-Control: no-store`. This stops browsers and
  shared caches from storing the page.
- Load no third-party resources (scripts, fonts, images, analytics or
  embeds) on the confirmation page. This stops the URL from leaking to other
  sites.
- Never log the raw token. Do not write it to server logs, client logs,
  error messages or analytics.
- Keep token verification and the database lookup on the server. Do not move
  the token check or the booking query into browser code.

### Application token safety (SU-2a check)

This section records what the current SU-2a code on
`feature/SU-2a-slots-booking-action` does. No application code was changed
for this review.

- **Secure token for every new booking:** yes. `createAppointment()` calls
  `generateConfirmationToken()` for every new booking. It uses
  `randomBytes(32)` from `node:crypto` and encodes the token as base64url.
- **Hash calculated on the server:** yes. `hashConfirmationToken()` uses
  `createHash('sha256')` on the server. The raw token is never stored.
- **Hash format validated before insertion:** yes.
  `createAppointment()` checks the hash with `isValidConfirmationTokenHash()`
  before it calls `insertAppointment()`. `insertAppointment()` checks the hash
  again before any database call. It accepts only 64 lowercase hex characters.
  The database `CHECK` constraint in this proposal is a second guard.
- **Missing or invalid token or hash fails safely:** yes for confirmation
  lookup. `getBookingConfirmation()` and `queryBookingConfirmation()` return
  `null` when the token is missing, empty or not 43 base64url characters.
  For booking creation, the server always generates the token itself. If
  token generation throws, `createAppointment()` catches the error and
  returns a generic error. If the database rejects the row, the insert
  returns a generic error. No raw database error is returned.
- **Raw token and hash exposure:** the hash is never returned by the app.
  The insert selects only `reference`. The confirmation lookup returns only
  reference, service name, date, time and status. The raw token is returned
  only from the server-side flow to build the customer's confirmation
  redirect URL.

#### Previous gap (closed)

An earlier draft of this document said the application did not validate the
hash format before insertion. The current SU-2a code does validate it in
`createAppointment()` and `insertAppointment()` before any database call. A
malformed hash is rejected and never sent to the database. The database
`CHECK` constraint in this proposal stays as a second guard.

### Existing bookings without tokens

- Existing rows get `null`.
- Confirmation lookup requires a matching non-null hash, so old bookings
  cannot be opened by reference alone. Their confirmation page shows "not
  found" and asks the customer to call the pharmacy.
- No backfill is proposed. A backfill cannot give old customers a token
  securely. If needed later, staff could generate a token for one booking
  through an approved staff flow.

### Schema types to update

`src/types/database.ts` on the database branch needs the new column:

- `Row`: `confirmation_token_hash: string | null`
- `Insert`: `confirmation_token_hash?: string | null`
- `Update`: `confirmation_token_hash?: string | null`

Regenerate the Supabase types after the migration is applied.

## Deployment note

The SU-2a booking code already writes `confirmation_token_hash` on insert.
Until this migration is applied in the shared database, new booking inserts
will fail. Apply the migration before deploying SU-2a.

## Not included

- No change to the reference format or sequence.
- No change to RLS policies or grants.
- No change to SU-1, SU-2b or SU-3 code.
