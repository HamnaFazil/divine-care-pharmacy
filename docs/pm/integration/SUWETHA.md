# Integration guide: Suwetha

Owns: `src/app/(public)/` (home, services, contact, book), `src/components/public/`,
`src/components/booking/`, `src/lib/services.ts`, `src/lib/slots.ts`,
`src/lib/booking.ts`. Also Sprint Master for the weekly check-in.

Reviewed by: Hamna. You review: Athiethan's pull requests.

## What will be ready for you

| Item | State |
| --- | --- |
| Brand colours as Tailwind classes | **READY** on `develop` |
| shadcn components (button, input, card, dialog, calendar, select, …) | **READY** on `develop` |
| `phoneSchema`, `nameSchema`, `optionalEmail`, `firstError` from `@/lib/validation` | **READY** on `develop` (arrives with `HA-2` if not yet merged) |
| Supabase browser client, `createClient` from `@/lib/supabase/client` | Ready with `HA-1a` / `TH-1a` |
| `services` and `appointments` tables | **BLOCKED** on `TH-1a` |

## Colour and format rules

Use the theme classes, not raw hex values:

| Purpose | Class | Colour |
| --- | --- | --- |
| Buttons and links | `bg-primary`, `text-primary` | `#1E7A1C` |
| Logo green | `text-brand-green` | `#258C21` |
| Headings | `text-brand-dark-green` | `#0B4D12` |
| Light tint | `bg-brand-light-green` | `#E8F5E9` |
| Page background | `bg-background` | `#F8F9FA` |

Money is `Rs. 1,250.00`. Dates are `DD/MM/YYYY`. Times are 12-hour, for
example `8:30 am`, in `Asia/Colombo`. Use Thamilini's `src/lib/format.ts`
helpers (`formatRs`, `formatDate`, `formatTime`, `todayInColombo`) once they
exist rather than writing your own.

## Shared validation

```ts
import { phoneSchema, nameSchema, firstError } from '@/lib/validation'
```

`phoneSchema` accepts `0773254201` and `+94773254201` and rejects `12345`.
It strips spaces and dashes before checking, so `077 325 4201` is accepted.
Use these in the booking form instead of inventing rules.

## Please do not edit

`src/lib/supabase/**`, `src/lib/auth.ts`, `src/lib/validation.ts`,
`src/proxy.ts`, `src/app/login/**`, `src/components/auth/**`,
`src/app/staff/**`, `next.config.ts`, `.github/**`.

## Important boundary

The public pages are open to visitors. Do not import `@/lib/auth` or
`@/lib/supabase/admin` into them: the admin client uses the service-role key
and must never be loaded in a browser. If a public page needs data, read it
with the browser client under row-level security, or through a small server
action.

## Checklist before you open your pull request

- [ ] Pages live in `src/app/(public)/` and components in
      `src/components/public/` or `src/components/booking/`.
- [ ] Brand classes used, not raw hex.
- [ ] Empty, loading and error states exist on every screen.
- [ ] Works at 360 px width.
- [ ] `npm run lint`, `npm run typecheck` and `npm run build` pass.
- [ ] No keys, passwords or real customer data in the diff.

## Blocked

`SU-2a` (time slots and the booking action) needs the database tables and
`TH-1b`. `SU-1` can be built as static pages without waiting.
