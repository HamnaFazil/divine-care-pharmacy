# TH-1a contract: what the auth helpers need from `profiles`

Owner of the migration: **Thamilini**. This file only states the requirement.
It is not a migration, and no table has been created by the author of this
file. Nothing here should be copied into `supabase/migrations/` by anyone
except Thamilini.

The Work Guide makes `HA-1a` depend on `TH-1a` because the auth helpers read
the `profiles` table on every request. Until that table exists on the shared
Supabase project, `HA-1a` and `HA-1b` can only be checked for TypeScript
errors, not for behaviour.

## What the code reads

`src/lib/auth.ts` (`getCurrentUser`) runs exactly one query:

```ts
const { data: profile } = await supabase
  .from('profiles')
  .select('full_name, status')
  .eq('id', user.id)
  .single()
```

`src/app/login/actions.ts` runs:

```ts
const { data: profile } = await supabase
  .from('profiles')
  .select('status')
  .eq('id', data.user.id)
  .single()
```

`src/lib/supabase/middleware.ts` does not read `profiles` at all; it only asks
Supabase who the user is.

## Required shape

| Column | Type | Requirement |
| --- | --- | --- |
| `id` | `uuid` | Primary key, references `auth.users (id)` on delete cascade. Must equal the auth user id. |
| `full_name` | `text` | Not null. Shown in the staff shell ("Signed in as …"). |
| `status` | `text` | Not null, default `'active'`, with a check constraint allowing exactly `'active'` and `'inactive'`. |

Additional columns (`role`, `email`, `must_change_password`, timestamps) are
welcome but **not needed** by this task. The login code compares `status` to
the literal string `'active'`, so the values must be lowercase and spelled
exactly that way. A value such as `'Active'` would lock everybody out.

## Required trigger

The Work Guide, `HA-1a` step 2, expects "the trigger that creates a profile
for each new login". Without it, this sequence happens:

1. The owner creates an account in **Authentication → Users**.
2. The person signs in successfully.
3. `getCurrentUser()` finds no `profiles` row, returns `null`.
4. `requireUser()` redirects to `/login`, with no error message.

That looks like a broken password or an inactive account, but the real cause
is a missing row. It is the most likely support question of Iteration 4, so
please add a trigger on `auth.users` (commonly `handle_new_user`) that inserts
a matching `profiles` row.

## Row-level security

`getCurrentUser()` uses the normal signed-in client, not the service-role key.
So the signed-in user must be able to `select` their own row:

```sql
create policy profiles_select_own on public.profiles
  for select using (auth.uid() = id);
```

If RLS is enabled with no select policy, the query returns no row, and the
same silent redirect loop appears.

## How to confirm it works

- [ ] A row appears in `profiles` immediately after a user is created in the
      dashboard.
- [ ] `status` is `'active'` for that row.
- [ ] The value in `profiles.id` equals the id in `Authentication → Users`.
- [ ] Setting `status` to `'inactive'` and reloading `/staff` sends the person
      back to `/login`.
- [ ] Setting it back to `'active'` lets them in again.

## What this file deliberately does not do

It does not create the table, the trigger, any policy, or any file in
`supabase/migrations/`. Database changes belong to Thamilini alone, and only
she runs `npx supabase db push` on the shared project.
