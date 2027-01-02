# Deployment and handover

## Host: Vercel Hobby

The intended host is **Vercel on the Hobby (free) plan**. This is a university
project with limited funding, so the team does not plan to pay for hosting.

The site is **not deployed yet**. No Vercel project exists, GitHub is not
connected to Vercel, and this repository does not include the production
environment values or the shared Supabase project.

### Hobby plan limits and permitted use

Read these points before any deployment, and check the current Vercel pages
again at deployment time because plan terms and limits can change:

- **Non-commercial use only.** Vercel's Terms of Service, section 4, says the
  Hobby plan may be used only for personal or non-commercial use. The project
  must not assume that running a pharmacy business, taking payments or
  advertising a commercial service is allowed under Hobby. **The supervisor
  must confirm that the intended use is permitted before anyone deploys.** If
  it is not permitted, the team must pick another host or another plan.
- **Usage limits.** Hobby includes a fixed monthly allowance, for example
  1,000,000 function invocations, 4 CPU-hours of active CPU, 360 GB-hours of
  provisioned memory, 100 GB of fast data transfer and 5,000 image
  optimization transformations. Vercel can pause or restrict a project that
  exceeds fair use, and may change Hobby features or limits at any time.
- **No availability promise.** Do not promise uptime, availability or a
  service level to the pharmacy. Hobby has no uptime guarantee.
- **No Pro-only features.** Do not design around Pro features such as multiple
  function regions, password protection options, or higher limits. The plan
  must stay on free features only. Do not add paid services or subscriptions.
- **Free Supabase project.** A Free Supabase project can pause after about a
  week of low database activity. See "Supabase pausing" below.

## Preparation completed on feature/HA-3-deployment (2 January 2027)

These changes are on `feature/HA-3-deployment`, based on `develop` at
`37f4549`. They are committed locally and not pushed or deployed yet:

- Node.js 24 is pinned in `package.json` (`engines.node: "24.x"`) and in the
  GitHub Actions workflow (`node-version: "24"`). Local Node is 24.11.1.
- The login rate limiter reads the client address from the headers Vercel sets
  (`x-vercel-forwarded-for`, then `x-real-ip`, then `x-forwarded-for`) instead
  of the Netlify-only header. Non-IP and list values are rejected.
- Unit tests cover the new IP extraction, missing IP handling, invalid IP
  rejection and the rate-limit behaviour.
- `docs/deployment.md`, `docs/security-notes.md` and
  `docs/pm/release-checklist.md` now describe Vercel Hobby.
- No `vercel.json` is added. Next.js is detected automatically; build and
  region settings live in the Vercel dashboard and `package.json`.

## Tasks that wait for shared database integration

TH-1a is merged into `develop` in PR #4 (merge commit `c7f7dde`), and its
migrations are in `supabase/migrations/`. These tasks cannot be completed
before the shared Supabase project exists and the migrations are applied:

- Apply the TH-1a migrations to the shared Supabase project (Thamilini).
- Create the shared Supabase project, enable the dashboard settings in
  `docs/security-notes.md`, and create a real staff user.
- Set the real `NEXT_PUBLIC_SUPABASE_URL` and keys in the Vercel project.
- Set the function region after the Supabase region is known.
- Test the booking flow, staff sign-in, RLS and the live headers on the
  deployed site.
- Review the Report-Only CSP violations on the deployed site before any move
  to an enforcing policy.

## Node.js version configuration

- `package.json` sets `"engines": { "node": "24.x" }`. Vercel reads this field
  and uses Node.js 24 for the build and for server functions. This overrides
  the Node.js version in Project Settings.
- `.github/workflows/ci.yml` uses `node-version: "24"`, so CI, local
  development and Vercel all use Node.js 24. The local machine runs Node
  24.11.1.
- Vercel currently supports Node.js 24.x, 22.x and 26.x; Node.js 20 is
  disabled. Keep to 24.x unless the team agrees on a change.
- No dependency was upgraded or downgraded for this change.

## Repository and production branch strategy

- Production branch: `main`. Only a release pull request (`develop` → `main`,
  merge commit, not squash) updates it.
- Integration branch: `develop`. Feature branches merge into `develop` after
  review.
- Vercel from GitHub: in the Vercel dashboard, **Add New → Project → Import Git
  Repository**, select the GitHub repository, and leave the root directory at
  the repository root. Do this only after the supervisor confirms Hobby use
  and the release is ready.
- Do not add a `vercel.json`. Next.js is detected automatically. Configure the
  function region in Project Settings → Functions.

## Build and deployment settings

- Framework preset: Next.js (detected automatically).
- Build command: `npm run build` (`next build`).
- Install command: the default (`npm install`). The lockfile is committed.
- Output: handled by the Next.js preset; do not override it.
- Node.js version: from `engines.node` (`24.x`).
- `next.config.ts` reads `NEXT_PUBLIC_SUPABASE_URL` during load, so that
  variable must exist in the build environment (Production, and Preview if
  preview builds run). A missing or non-HTTPS URL fails the build loudly.

## Environment variables

The same four names as `.env.example` are used. Keep the real values in
`.env.local` locally and in Vercel environment settings in production. Never
read, print or commit `.env.local`. Share values through the team password
manager, not chat.

| Name | Sensitive | Production | Preview | Development |
| --- | --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | No, inlined at build time | Shared Supabase project URL | Only a safe preview value; see below | Local `.env.local` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | No, inlined at build time | Shared anon key | Only a safe preview value; see below | Local `.env.local` |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes, server-only | Shared project key | **Leave unset** unless a separate preview Supabase project exists | Local `.env.local` |
| `NEXT_PUBLIC_SITE_URL` | No, inlined at build time | Live HTTPS origin, e.g. `https://<domain>` | Preview origin is not fixed; leave unset or use a placeholder | `http://localhost:3000` |

Scope rules in Vercel (Project Settings → Environment Variables):

- **Production**: used by the production deployment and its build. This is
  where the real values go.
- **Preview**: used by every branch and pull request deployment. `NEXT_PUBLIC_*`
  values are inlined into the build, so a Preview value is baked into each
  preview build and cannot be swapped per request. Do not point Preview at the
  production Supabase project with the service-role key.
- **Development**: used only by `vercel dev`. Local `next dev` uses
  `.env.local` instead.

Other rules:

- Never prefix `SUPABASE_SERVICE_ROLE_KEY` with `NEXT_PUBLIC_`. It is read
  only by `src/lib/supabase/admin.ts`, which imports `server-only`.
- The first build of a new Vercel project uses the Production environment
  variables. Set them before the first build.
- Changing a `NEXT_PUBLIC_*` value requires a new deployment to take effect.
- A missing public variable fails with one clear message from
  `src/lib/supabase/env.ts`. A missing service-role key makes
  `createAdminClient()` throw by name.

## Supabase authentication settings

In the Supabase dashboard, open Authentication → URL Configuration:

- **Site URL**: the live HTTPS origin, for example `https://<domain>`.
- **Redirect URLs**: the live origin and the URLs the app actually uses for
  sign-in and session refresh. Add the Vercel production domain and, if
  previews are tested with auth, each preview URL pattern explicitly. Do not
  use a broad wildcard that covers unrelated sites.
- `NEXT_PUBLIC_SITE_URL` records the same live origin in Vercel, but the app
  code does not read it and it does not control redirects.

## Preview database safety

- Preview deployments must not write to, or hold credentials that bypass row
  level security on, the shared production database.
- Safest option before a second Supabase project exists: keep
  `SUPABASE_SERVICE_ROLE_KEY` out of the Preview scope and point Preview at a
  separate Supabase project (a second free project can be created later).
- New Vercel projects protect preview deployments by default: preview URLs
  require Vercel Authentication (team members) and Standard Protection is on.
  Keep that protection on while previews can reach any shared data.
- The public pages now read active services through `src/lib/services.ts`.
  The booking flow (`SU-2a`, `SU-2b`) and the staff shell (`TH-1b`, open PR #7)
  are not merged into `develop` yet. Previews stay limited to public page checks
  until the shared Supabase project and those branches are available.

## Function region

- New Vercel projects default to `iad1` (Washington, D.C., USA).
- Hobby allows **one** function region. Multiple regions are a Pro feature.
- After the shared Supabase project is created, read its region in the Supabase
  dashboard and choose the closest Vercel region in Project Settings →
  Functions (or set `regions` if a `vercel.json` is ever needed). Do not guess
  the region now.
- Static files are served from the CDN in every region and are not affected by
  this setting.

## Client address for rate limiting

The per-client login limit reads the client address the Vercel platform sets on
each request:

1. `x-vercel-forwarded-for` — Vercel's own client IP value; it stays Vercel's
   value even if another proxy is placed in front of Vercel.
2. `x-real-ip` — Vercel documents this as identical to `x-forwarded-for`.
3. `x-forwarded-for` — Vercel documents that it overwrites this header to
   prevent IP spoofing and does not forward external values.

Vercel's request header documentation:
`https://vercel.com/docs/headers/request-headers`.

`clientAddressFromHeaders()` in `src/lib/rate-limit.ts` accepts only a single
valid IPv4 or IPv6 address. A comma-separated list, an empty value or any other
text returns `null` and the per-client limit is skipped for that request. If
the first present Vercel header is invalid, the function does not fall through
to another header. The per-email limit of five failures in five minutes always
applies.

Skipping is deliberate. The check runs before the password is verified, so one
shared fallback bucket would let a single attacker refuse every sign-in on the
site. On Vercel the header is present on every request, so the skip is a
degraded-mode safeguard, not the normal path. Anyone placing a proxy in front
of Vercel must preserve Vercel's client address headers. Never move to a host
that leaves these headers client-controllable without updating this function.

## Security headers and the Content Security Policy

`next.config.ts` sets seven headers on every response, through one `headers()`
rule that matches `/(.*)`:

- the six enforcement headers: `X-Frame-Options`,
  `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`,
  `Strict-Transport-Security` and `X-DNS-Prefetch-Control`;
- `Content-Security-Policy-Report-Only`.

The policy is **Report-Only, not enforcing.** The application sends no
enforcing `Content-Security-Policy` header, configures no `report-uri` or
`report-to` endpoint, and **does not block** a resource that would violate the
policy. Do not describe the site as CSP-enforced or CSP-hardened.
`docs/security-notes.md` holds the full reasoning.

What the policy allows, and why:

- `default-src 'self'`, with `img-src 'self' blob: data:` and
  `font-src 'self'`; Inter is self-hosted, so no font CDN is needed.
- `script-src 'self' 'unsafe-inline'` and `style-src 'self' 'unsafe-inline'`.
  Next.js streams its bootstrap data as inline scripts without a nonce, and a
  nonce does not work with the Cache Components mode this app builds with. The
  toast layer injects a `<style>` element at runtime, and the Base UI
  positioners set inline style attributes.
- `'unsafe-eval'` is added **in development only**; the production policy omits
  it.
- `connect-src 'self'` plus the origin of `NEXT_PUBLIC_SUPABASE_URL`.
- `frame-src 'none'`, `object-src 'none'`, `form-action 'self'`,
  `base-uri 'none'` and `frame-ancestors 'none'`.

Moving to an enforcing header is not part of this iteration; it needs the
observed violations driven to zero on the deployed site first.

## HTTPS and header verification

Vercel serves production and preview deployments over HTTPS with a valid
certificate and redirects HTTP to HTTPS. After the first deployment:

- Open the live URL and confirm the padlock and HTTPS.
- Confirm all seven headers from `next.config.ts` are present on a live HTTPS
  response, and that `X-Powered-By` is absent.
- Confirm that no enforcing `Content-Security-Policy` header is present and
  that the live policy contains no `'unsafe-eval'`.
- Check the browser console for Report-Only CSP violations on each page type,
  including `/login` and the staff area after sign-in.
- Confirm that a failed sign-in beyond the limit is refused with a wait time,
  which also shows the per-client limit sees a real client address on Vercel.
- Record the results in `docs/security-notes.md`.

## Deployment monitoring

- Use the Vercel dashboard: the project's Deployments list, build logs and
  runtime logs (Observability). Check a deployment after every release.
- No paid monitoring or paid subscription is added.
- Keep the free uptime monitor for Supabase described under "Supabase
  pausing".
- A failed production build does not replace the current production
  deployment; the previous deployment keeps serving.

## Rollback procedures

- **Instant rollback:** in Vercel, open the project's Deployments, select the
  last known good production deployment and choose **Rollback**. On Hobby this
  targets the previous production deployment; check the current Vercel
  documentation at deployment time.
- **Rollback through Git:** revert the release merge on `main` with a new
  commit or open a revert pull request, then let Vercel deploy `main` again.
- **Database rollback:** a Vercel rollback does not roll back Supabase. Any
  migration change (owned by Thamilini) needs its own forward fix or a
  documented reverse migration before release. Free Supabase has no
  point-in-time recovery.
- Record each rollback in the release notes and tell the supervisor.

## Release steps (only after all blockers are cleared)

1. Confirm the supervisor has approved Vercel Hobby use and the shared
   Supabase project exists.
2. Confirm the TH-1a migrations (merged in PR #4) are applied to the shared
   Supabase project.
3. Complete all Iteration 5 branches and merge them into `develop`.
4. Run `npm test`, `npm run typecheck`, `npm run lint` and `npm run build`
   locally or rely on PR CI — all must pass.
5. Open the release pull request `develop` → `main` (`Release: Iteration 6`),
   get the reviewer approval, and merge with a merge commit.
6. In Vercel, import the repository, set the production branch to `main`, add
   the four environment variables with the right scopes, and set the function
   region.
7. Set Supabase Site URL and redirect URLs.
8. Watch the first production deployment, then run the live checks above.
9. Tag the release locally and on the remote:

```sh
git checkout main
git pull
git tag iteration-6
git push origin iteration-6
git checkout develop
```

10. Do not report a feature as verified until it has been observed on the live
    site.

## Known blockers before staff sign-in works in production

- **TH-1a migrations (Thamilini):** the `profiles` table, trigger and RLS
  policies are merged into `develop` in PR #4 (merge commit `c7f7dde`) and live
  in `supabase/migrations/`. They have not been applied to a shared Supabase
  project. Until Thamilini applies them, every `profiles` lookup fails and no
  staff sign-in can succeed. The contract is in `docs/pm/th-1a-contract.md`.
- The Supabase project, real staff user, dashboard settings and Vercel project
  are still outstanding.
- **Staff shell (Thamilini):** TH-1b is open in PR #7 and not merged into
  `develop` yet. The staff area on `develop` uses a temporary page.
- **Booking (Suwetha):** SU-1 is merged into `develop` in PR #6 (merge commit
  `0ef596f`). `src/lib/services.ts` now reads active services from Supabase;
  it is not a stub. The public pages link to `/book`, but no `/book` route
  exists on `develop` yet. SU-2a and SU-2b are unmerged branches with no pull
  request yet, so the booking flow cannot save data yet.
- Supervisor confirmation of Hobby permitted use is still outstanding.

## Live test

On a phone, over HTTPS (the padlock), after the live test checks in
`docs/security-notes.md`:

- Book an appointment from the public pages.
- Log in as staff.
- Confirm a booking.
- Add stock.
- Open the low-stock order list.
- Confirm the seven headers, the absent `X-Powered-By`, and no enforcing CSP.
- Confirm that no `'unsafe-eval'` appears in the live policy.
- Log out and try every `/staff` address.
- Search the downloaded files for the first ten characters of the service key.
  It must not appear.

## Supabase pausing and backups

- Free Supabase projects pause after about a week of low database activity.
  Opening the project in the dashboard or real app requests count as activity;
  a few requests a day usually prevent a pause, but that is not a guarantee.
  A paused project can be restored from the dashboard; check the current rules
  at deployment time.
- Keep a free uptime monitor that opens the public `/services` page every few
  minutes so the project receives activity.
- Write down the backups included in the free plan. Agree a manual export
  routine with Thamilini before handover. Free plan includes no point-in-time
  recovery.

## Handover

Ask the pharmacy owner to create their own GitHub, Supabase and Vercel accounts
with their email. Invite them as owner or admin, then transfer or recreate the
project under those accounts. Note that Vercel Hobby usage still needs to meet
the Hobby terms after transfer.

Share passwords only through a password manager, never in chat or in GitHub.
Supabase, GitHub and Vercel all have current steps for transferring ownership;
follow those steps at handover time rather than an old screenshot.

Hand the owner:

- The live address
- How to log in
- Where accounts are created (Supabase dashboard, not an in-app screen)
- The backup routine agreed with Thamilini
- This file and `docs/security-notes.md`
