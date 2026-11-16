# Project Manager documentation

Owner: Hamna (Project Manager). These files are coordination material, not
application code. They describe how the team works together and what each
member needs in order to start.

The official Work Guide remains the source of truth. If anything here
disagrees with the guide, the guide wins and this file is wrong.

## What is here

| File | Purpose |
| --- | --- |
| `README.md` | This index |
| `release-checklist.md` | Merge order, release pull requests, tags and the weekly routine |
| `th-1a-contract.md` | What `HA-1a` needs from the `profiles` table that `TH-1a` creates |
| `integration/THAMILINI.md` | How to use the auth helpers in the staff shell |
| `integration/SUWETHA.md` | How to build the public pages and booking flow |
| `integration/ATHIETHAN.md` | How to build products and stock screens |
| `integration/SANDEEPA.md` | How to build the low-stock order list |

Existing team documents stay where they are: `docs/team-rules.md`,
`docs/security-notes.md` and `docs/deployment.md`.

## Status legend used in these files

- **READY** — available on `develop`, safe to use now.
- **BLOCKED** — waiting on another branch or on a database change.
- **TODO** — not written yet; the owner named in the guide will do it.

A status only says the file or feature exists. It never claims that a database
integration, a real login, row-level security or a live deployment has been
tested. Those are checked separately and recorded with their actual result.

## Current state of the project

| Item | State |
| --- | --- |
| Part A repository setup | Done. `develop` is the default branch, CI runs on pull requests. |
| `develop` contents | Skeleton only: Next.js, packages, shadcn components, brand colours, folder map. |
| `TH-1a` database migration | **Not in the repository.** `supabase/` holds only `.gitkeep`. |
| Auth helpers (`HA-1a`) | Written and committed on a work branch. **Blocked** on `TH-1a` for testing. |
| Login page (`HA-1b`) | Written and committed on a work branch. **Blocked** on a real account to test. |
| Security headers and validation helpers (`HA-2`) | Written. Headers can be checked locally; the RLS probe is **blocked**. |
| Deployment documentation (`HA-3`) | Written. **No deployment has happened.** |

## Next.js 16 Cache Components (read before adding a page)

`next.config.ts` enables `cacheComponents`. With it, `next build` fails when a
page reads `searchParams`, `cookies()` or `headers()` outside a `<Suspense>`
boundary. `src/app/login/page.tsx` and `src/app/staff/page.tsx` therefore
carry:

```ts
export const instant = false
```

Keep that line on any page that reads the session, and expect to add it to new
staff pages. The alternative is to move the read into a child component
wrapped in `<Suspense>`, which lets the rest of the page prerender; see
`node_modules/next/dist/docs/01-app/02-guides/authentication-with-cache-components.md`.

Do not remove `cacheComponents` from `next.config.ts` without agreeing it with
the whole team: it changes caching behaviour on every screen, and `next build`
has been verified only with it enabled.

## How to use this folder

1. Read the merge-order table in `release-checklist.md` before starting work.
2. Open your own `integration/<NAME>.md` file and work through its checklist.
3. If you are blocked, add the task ID and the reason to your Jira board and
   tell the Project Manager in the group chat. Do not start work that the
   merge order puts after an unmerged branch.
