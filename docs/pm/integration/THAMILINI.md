# Integration guide: Thamilini

Owns: `supabase/` (config, migrations, seed), `src/types/database.ts`,
`src/app/staff/` shell and dashboard, `src/app/staff/appointments/`,
`src/components/shell/`, `src/components/appointments/`,
`src/components/dashboard/`, `src/lib/format.ts`, `src/lib/appointments.ts`,
`src/lib/dashboard.ts`.

Reviewer for: Hamna's pull requests. Reviewed by: Sandeepa.

## What will be ready for you after HA-1a and HA-1b merge

| Export | From | Use |
| --- | --- | --- |
| `getCurrentUser()` | `@/lib/auth` | Returns `{ id, email, fullName }` or `null`. Use in a layout or server page when you need the person's details. |
| `requireUser()` | `@/lib/auth` | Same, but redirects to `/login` when there is no active user. Use at the top of any staff page. |
| `LogoutButton` | `@/components/auth/LogoutButton` | A small form button that signs out and returns to `/login`. Place it in the top bar. |

`requireUser()` also returns `null` for a profile whose `status` is not
`'active'`, so an inactive person is treated as logged out. You do not need to
check the status yourself.

```tsx
import { requireUser } from '@/lib/auth'

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser()
  return <>{/* sidebar, top bar, <LogoutButton /> */}{children}</>
}
```

## Next.js 16 Cache Components: keep this line

The staff shell reads the session through `requireUser()`, which calls
`cookies()`. Because `next.config.ts` enables `cacheComponents`, that read
cannot be prerendered and `npm run build` fails without an opt-out. Put this
at the top of `src/app/staff/layout.tsx` (and any staff page that is not
already covered by the layout):

```ts
export const instant = false
```

The only other fix is wrapping the session read in a `<Suspense>` boundary.
Do not remove `cacheComponents` from `next.config.ts`; agree that with the
whole team first. Details in `docs/pm/README.md`.

## What is yours to replace

- `src/app/staff/page.tsx` currently holds a temporary page that prints the
  signed-in person's name. It exists only so `HA-1a` could be tested. Replace
  it with the real dashboard.
- `src/app/staff/.gitkeep` and `src/components/auth/.gitkeep` remain next to
  real files and can be deleted in your branch; they do nothing.

## Please do not edit

`src/lib/supabase/**`, `src/lib/auth.ts`, `src/lib/validation.ts`,
`src/proxy.ts`, `src/app/login/**`, `src/components/auth/**`, `next.config.ts`
and `.github/**`. If you need a change in one of those, ask in the group chat
or send a small pull request and tag Hamna.

## The database contract

`docs/pm/th-1a-contract.md` lists exactly what the auth helpers read from
`profiles`. The short version: `id` equal to the auth user id, `full_name`,
and a lowercase `status` of either `'active'` or `'inactive'`, plus a trigger
that creates the row for every new login.

Without the trigger, a person can sign in and still be sent back to `/login`
with no message, because no profile row exists. This is the first thing to
check if login "does not work".

## Checklist before you open your pull request

- [ ] `TH-1a` migration is committed and pushed by you, with a timestamped
      filename.
- [ ] `profiles` matches `docs/pm/th-1a-contract.md`.
- [ ] A profile row is created automatically for a new user.
- [ ] `requireUser()` is used in the staff shell.
- [ ] `LogoutButton` is in the top bar.
- [ ] `npm run lint`, `npm run typecheck` and `npm run build` pass.
- [ ] The shell works at 360 px width.
- [ ] No keys or real customer data in the diff.

## Blocked on you

`HA-1a`, `HA-1b` and every staff screen cannot be tested until `TH-1a` is
merged. Please announce in the group chat when `supabase db push` has run on
the shared project.
