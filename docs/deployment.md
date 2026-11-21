# Deployment and handover

## Host

Use Netlify on the free plan. The work guide names Netlify as the simpler
choice for Next.js. Vercel's free plan is not for a business site. Cloudflare
Pages is allowed, but it needs an extra Next.js adapter.

Before creating the site, read Netlify's current terms and confirm a community
pharmacy site is allowed. If that is unclear, ask the supervisor.

The site is not deployed yet. This repository does not include a host account,
the production environment values, or the Supabase project.

## Environment variables

The app reads four variables. The names are the same as `.env.example`, and the
`NEXT_PUBLIC_` prefix decides whether a value may reach the browser.

| Name | Scope | Used for |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public, inlined at build time | Supabase endpoint for the browser and server clients |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public, inlined at build time | Anonymous key; every query still obeys row-level security |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only | Read only by `src/lib/supabase/admin.ts`; bypasses RLS, so it must never be prefixed `NEXT_PUBLIC_` |
| `NEXT_PUBLIC_SITE_URL` | Public, inlined at build time | The site origin used in Supabase redirect URLs, including `https://` |

Rules:

- Keep the real values in `.env.local` locally and in the host's environment
  settings in production. `.gitignore` line 34 ignores `.env*`, and `.env.local`
  has never been committed.
- Never add `NEXT_PUBLIC_` to the service-role key, and never import
  `src/lib/supabase/admin.ts` from a component that runs in the browser — the
  `server-only` import turns that into a build error.
- A missing public variable fails fast with one clear message from
  `src/lib/supabase/env.ts`. A missing service-role key makes
  `createAdminClient()` throw by name instead of quietly running as an
  anonymous user.
- Share values through the team password manager, not chat.

## Client address for rate limiting

The per-client login limit reads `x-nf-client-connection-ip`, the header
Netlify sets at its edge and strips from requests that try to supply their own.
If that header is missing — local `next dev`, or a host that does not set it —
the per-client limit is skipped for that request. The per-email limit of five
failures in five minutes always applies.

Skipping is deliberate. The check runs before the password is verified, so one
shared fallback bucket would let a single attacker refuse every sign-in on the
site. The cost is that a missing header stops the limit slowing password
spraying across many accounts; it never lifts the per-account limit, and
Supabase's own sign-in limit still backs it up.

A proxy of your own in front of the site must pass that header through
unchanged. If the site ever moves to another host, point
`clientAddressFromHeaders()` in `src/lib/rate-limit.ts` at that host's
equivalent header (Cloudflare Pages: `cf-connecting-ip`). Never fall back to
`x-forwarded-for`, which any client can set.

## Verify before deploying

Run these from the repository root. All four must exit 0 before a release:

```sh
npm test          # 54 unit tests, no extra dependency (Node's built-in runner)
npm run typecheck # tsc --noEmit
npm run lint      # eslint
npm run build     # next build, production output
```

A healthy build on Next.js 16.4.5 reports `Compiled successfully` and these
routes:

```
┌ ○ /
├ ○ /_not-found
├ ƒ /login
└ ƒ /staff

ƒ Proxy (Middleware)
```

`○` means prerendered static output, `ƒ` means rendered on demand. If `/staff`
ever appears as `○`, the session check has been accidentally made static and
the release must be stopped.

The build reads `.env.local` when it is present locally, which is expected. Do
not paste its contents into a ticket, a commit or a chat message.

## Deploy

1. Create the Netlify account and choose Import from Git.
2. Select `divine-care-pharmacy`.
3. Set the production branch to `main`.
4. Build command: `npm run build`. Let Netlify detect Next.js.
5. Add the four environment variables from the table above in Site
   configuration > Environment variables. Scope them to the production
   context. Set `NEXT_PUBLIC_SITE_URL` to the live address, including
   `https://`.
6. In Supabase, open Authentication > URL Configuration and set the Site URL
   and redirect URLs to that live address.
7. Merge `develop` into `main` with the Iteration 6 release pull request.
   Use a merge commit, not squash. Watch the first deploy. Fix build errors
   with a small pull request into `develop`, then release again.
8. After the merge:

```sh
git checkout main
git pull
git tag iteration-6
git push origin iteration-6
git checkout develop
```

## Known blockers before staff sign-in works in production

These are not deployment steps; they are work owned elsewhere and must be done
first or the login screen will refuse every account:

- **TH-1a (Thamilini):** the `profiles` table, its trigger and its RLS
  policies do not exist in this repository — `supabase/` holds only
  `.gitkeep`. The contract is in `docs/pm/th-1a-contract.md`. Until it is
  applied, every `profiles` lookup fails: the login action answers with its
  retryable "Something went wrong" message instead of signing anyone in,
  `requireUser()` finds no usable profile, and `/login` shows the retry notice
  rather than forwarding anyone to `/staff`.
- The Supabase project itself, a real staff user and the dashboard settings in
  `docs/security-notes.md` are still outstanding.

Do not report the authentication flow as verified until a real sign-in, a
session refresh on `/staff`, a failed sign-in and a logout have been observed
on the deployed site.

## Live test

On a phone, over HTTPS (the padlock):

- Book an appointment from the public pages.
- Log in as staff.
- Confirm a booking.
- Add stock.
- Open the low-stock order list.
- Confirm all six headers from `next.config.ts` are on a live response, and
  that `X-Powered-By` is absent.
- Log out and try every `/staff` address.
- Search the downloaded files for the first ten characters of the service
  key. It must not appear.

Record the result of that check in `docs/security-notes.md`.

## Supabase pausing and backups

Check the current free-plan pause rules. Set up a free uptime monitor that
opens the public `/services` page every few minutes so the project is not left
idle, and so the public page also reads the database.

Write down the backups included in the Supabase plan. Agree with Thamilini on
a manual export routine. That plan's backup contents were not checked yet.

## Handover

Ask the pharmacy owner to create their own GitHub, Supabase, and Netlify
accounts with their email. Invite them as owner or admin, then transfer or
recreate the project under those accounts.

Share passwords only through a password manager, never in chat or in GitHub.
Supabase and GitHub both have current steps for transferring ownership; follow
those steps at handover time rather than an old screenshot.

Hand the owner:

- The live address
- How to log in
- Where accounts are created (Supabase dashboard, not an in-app screen)
- The backup routine agreed with Thamilini
- This file and `docs/security-notes.md`
