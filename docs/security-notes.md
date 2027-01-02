# Security notes

These notes record what the application enforces in code, and which Supabase
dashboard settings still have to be confirmed by someone with access to the
project. They were not changed from this repository.

Last updated: 2 January 2027 (Vercel Hobby preparation on
`feature/HA-3-deployment`). Everything under "Enforced in the app" was
confirmed with `npm run lint`, `npm run typecheck`, `npm test` and
`npm run build` on `feature/HA-3-deployment` on 2 January 2027, using dummy
build-time environment values. The security headers were observed on local
`next dev` responses on 21 November 2026 — over plain HTTP on loopback, not on
the live HTTPS site. The Content Security Policy is
Report-Only and blocks nothing; it has its own section below and is not part
of what this section calls enforced. Nothing here has been exercised against a
real Supabase project yet — see "Not yet verified".

The intended host is **Vercel on the Hobby (free) plan**. The site is not
deployed yet. Hobby is limited to personal, non-commercial use under Vercel's
Terms of Service; supervisor confirmation is required before deployment. See
`docs/deployment.md`.

## Enforced in the app

### Security headers

`next.config.ts` sets these on every response through one `headers()` rule
that matches `/(.*)`:

- `X-Frame-Options: DENY` — the site cannot be framed.
- `X-Content-Type-Options: nosniff` — browsers must not guess content types.
- `Referrer-Policy: strict-origin-when-cross-origin` — no full URLs leak to
  other sites.
- `Permissions-Policy: camera=(), microphone=(), geolocation=()` — those
  browser features are switched off.
- `Strict-Transport-Security: max-age=63072000; includeSubDomains` — added in
  this iteration. Browsers ignore it over plain HTTP, so it only matters on the
  live HTTPS site.
- `X-DNS-Prefetch-Control: off` — stops speculative DNS lookups.

`poweredByHeader: false` removes the `X-Powered-By: Next.js` header, so the
framework version is not advertised.

A `Content-Security-Policy-Report-Only` header is also set on every response.
It is **not** an enforcing policy: it reports what would have been blocked and
blocks nothing. See "Content Security Policy (Report-Only)" below.

### Route protection

- Logged-out visitors who open any `/staff` address are sent to
  `/login?next=<path>`. `requireUser()` also sends inactive profiles to
  `/login`.
- `src/proxy.ts` runs the session refresh only on `/staff/:path*` and
  `/login`. Public pages no longer contact Supabase on every request, which
  keeps them fast and keeps the auth cookie out of public responses.
- The `next` value is used only when it points inside `/staff`. A value is
  rejected and replaced with `/staff` when it is an absolute URL, a
  protocol-relative path (`//evil.example`), contains a backslash, contains a
  control character, or merely starts with the letters (for example
  `/staffish`). A query string and a fragment after a real `/staff` path are
  allowed.
- `safeNextPath()` lives in `src/lib/route-guard.ts` and is unit tested.
- A signed-in person who opens `/login` with a normal page request is sent on
  to `/staff` (or to the validated `next` path) **only when their profile is
  `active`**. Someone with an inactive profile, no profile row, or a failed
  profile lookup stays on the login screen instead. Sending a signed-in person
  onward on the strength of their session alone would fight `requireUser()`,
  which refuses a non-active profile, and produced a `/staff` → `/login` →
  `/staff` loop. A server action POST is never redirected, because that would
  drop the submitted form.
- That decision is made in `src/app/login/page.tsx` through
  `loginScreenOutcome()` and `getSessionUserState()`, which share the single
  `profiles` read in `src/lib/auth.ts`. **The session proxy never reads
  `profiles`** and never redirects a signed-in visitor: it refreshes cookies and
  redirects only a request with no session away from `/staff`. Keeping the
  profile read out of the proxy means the middleware's only Supabase dependency
  is `auth.getUser()`, and the page that shows the login form is the only place
  that interprets profile state.
- A profile lookup that fails during that render is never treated as an
  inactive account and never redirects: the login screen shows "We could not
  check your staff access right now. Please refresh the page to try again."
  Because nothing is redirected, an outage cannot create a loop.
- The proxy matches `/staff` and `/staff/...` exactly, so a future route such as
  `/staff-directory` is not silently treated as part of the staff area.
- The navigation rules themselves live in `src/lib/route-guard.ts`, not in the
  proxy: that module imports neither Next.js nor Supabase, nor any other
  relative module, so `npm test` can exercise the real decisions without a
  bundler or a loader. `src/lib/supabase/middleware.ts` only builds the
  responses and calls those rules.

### Input validation

- `src/lib/validation.ts` holds the shared name, phone, email and password
  rules. The login form and the server action both use `loginSchema`, so the
  browser and the server cannot drift apart.
- The email is trimmed and lowercased before it reaches Supabase, so
  `Staff@Example.COM ` and `staff@example.com` are the same account.
- A malformed email or an empty password is rejected before any network call
  with a field-specific message: "Enter your email", "Enter a valid email",
  "Enter your password". Only failures returned by Supabase are deliberately
  indistinguishable from one another; the wording above is never used as the
  answer to a credentials check.
- Email is capped at 254 characters (the RFC 5321 maximum) and the password at
  200, so an oversized field is rejected after parsing and before hashing.

### Login rate limiting

`src/lib/rate-limit.ts` holds a fixed-window limiter used by the login action.
It counts failures rather than attempts: `check()` is read-only and
`recordFailure()` is the only method that spends budget, so an active staff
member who keeps signing in successfully never locks themselves out.

- Five failed attempts per email address in five minutes, keyed on the email
  alone. The key deliberately excludes the client address: combining the two
  would let an attacker reset the per-account budget by rotating a header.
- Twenty failed attempts per client address in five minutes, to slow password
  spraying across many emails.
- A successful sign-in resets both counters.
- The blocked message states how long to wait, for example "Too many
  attempts. Please try again in 2 minutes."
- The client address is read from the headers the Vercel platform sets, in
  this order: `x-vercel-forwarded-for`, then `x-real-ip`, then
  `x-forwarded-for`. Vercel documents `x-forwarded-for` as the client's public
  IP and states that it overwrites that header to prevent IP spoofing;
  `x-real-ip` is documented as identical, and `x-vercel-forwarded-for` keeps
  Vercel's own value even if another proxy sits in front of Vercel. The old
  Netlify-only header `x-nf-client-connection-ip` is no longer read.
- `clientAddressFromHeaders()` accepts only one valid IPv4 or IPv6 address.
  An empty value, a comma-separated list or any other text returns `null`. If
  the first present Vercel header is invalid, the function does not fall
  through to another header.
- This trust depends on the host. On a host that does not overwrite these
  headers, a client could set them; that is why the value is validated and why
  the function must be reviewed if the site moves off Vercel.
- The per-email limit is enforced on every request. The per-client limit is
  applied only when a valid address is present. Without one (local `next dev`,
  or a missing or malformed header) the client limit is **skipped**, never
  shared: the check runs before the password is verified, so one shared bucket
  would let a single attacker refuse every sign-in on the site.
- That trade is deliberate. A missing header weakens throttling of password
  spraying across many accounts, because only the per-account limit is left;
  a single account is still capped at five failures per five minutes, and
  Supabase's own sign-in limit still applies to both patterns. Production on
  Vercel sets the header on every request, so the skip is a degraded-mode
  safeguard, not the normal path. The live behaviour on Vercel has not been
  observed yet.
- Tracked keys are capped at 5,000. Expired entries are dropped first, then the
  oldest keys, so a flood of distinct keys cannot grow the map without limit.

**Known limitations of in-memory rate limiting:**

- The counters live in process memory. On a host that runs several server
  instances, an attacker can spread attempts across instances, so the effective
  limit multiplies by the number of instances.
- A restart or a cold start clears every counter. On a serverless host the
  memory may not be shared between invocations at all.
- Nothing is shared across regions.

Supabase's own sign-in rate limit is the backstop for these cases, which is why
it must stay enabled in the dashboard. Moving the counters into a shared store
(for example Redis or a database table) is follow-up work, not a claimed
protection. Until then the limits slow down a single-instance attacker; they do
not make brute force impossible.

### Account enumeration

- Login uses `getUser()`, not `getSession()`.
- A wrong email and a wrong password return the same message: "Invalid email
  or password".
- `messageForAuthError()` maps every auth error that is not an explicit rate
  limit onto that same sentence, so a new Supabase error string cannot leak
  whether an account exists.
- An inactive profile is signed out and shown: "This account is inactive.
  Please contact the owner."
- A profile lookup that fails for another reason — database, network or
  row-level security — is **not** treated as an inactive account. The session
  is kept and the person sees "Something went wrong while signing you in.
  Please try again." That message never says whether the account exists, and it
  can only appear after Supabase has already accepted the password.
- The login screen is told how to present a failure by a `kind` value
  (`invalid`, `rate`, `inactive`, `unavailable`), so rewording a message cannot
  silently change its styling.
- Inactive-account detection reads `profiles.status`. That table is Thamilini's
  TH-1a work; see "Not yet verified".

### Service-role credential handling

- `src/lib/supabase/admin.ts` is the only place `SUPABASE_SERVICE_ROLE_KEY` is
  read.
- The module imports `server-only`, so importing it from a browser component
  fails the build instead of shipping the key.
- `createAdminClient()` throws a named error when either the URL or the key is
  missing. A request then fails loudly instead of quietly acting as an
  anonymous user.
- The admin client does not persist a session and does not auto-refresh a
  token: `persistSession: false`, `autoRefreshToken: false`.
- The key name has no `NEXT_PUBLIC_` prefix, so Next.js cannot inline it into
  browser JavaScript.
- `.env*` is ignored by `.gitignore` (line 34) and `.env.local` has never been
  committed. `.env.example` carries the variable names with empty values and
  no real credentials.
- `src/lib/supabase/env.ts` validates the public URL and anon key once, so a
  missing value produces one clear error rather than `undefined` reaching the
  SDK.

## Content Security Policy (Report-Only)

`next.config.ts` adds `Content-Security-Policy-Report-Only` beside the headers
above, through the same `headers()` rule. It is deliberately **not** an
enforcing `Content-Security-Policy` header:

- A browser may display `[Report Only] Refused to …` messages in its
  developer console. In Report-Only mode, those resources are not blocked.
- No CSP reporting endpoint (`report-uri` or `report-to`) is configured, so the
  browser does not send violation reports to this application or to any
  external service. Violations are still reported in the visitor's own browser
  developer console or local diagnostic tools.
- The application is therefore **not** CSP-enforced and should not be described
  as CSP-hardened. Switching to an enforcing policy is follow-up work, and only
  once observed violations have been driven to zero.

### Directives

- `default-src 'self'` — anything not named below may only load from this
  origin.
- `script-src 'self' 'unsafe-inline'`, with `'unsafe-eval'` added in
  **development only**.
- `style-src 'self' 'unsafe-inline'`.
- `img-src 'self' blob: data:`.
- `font-src 'self'` — Inter is self-hosted, so no font CDN is needed.
- `connect-src 'self'` plus the configured Supabase origin over HTTPS.
- `frame-src 'none'` and `object-src 'none'` — nothing may be embedded.
- `form-action 'self'` — forms may only post back to this site.
- `base-uri 'none'` — an injected `<base>` tag cannot re-point relative URLs.
- `frame-ancestors 'none'` — the CSP-level duplicate of
  `X-Frame-Options: DENY`.

No wildcard (`*`) source, no `ws:` or `wss:` source, and no plain `http:`
origin appears in the policy.

`'unsafe-inline'` is on `script-src` and `style-src` because of behaviour
observed in the built pages, not by preference:

- Next.js streams its bootstrap data as inline `<script>` elements; the built
  HTML contains those inline scripts and no nonces.
- A nonce-based policy is incompatible with the Cache Components / partial
  prerendering mode this app is built with, so a nonce cannot simply be added.
- The toast layer (sonner) injects a `<style>` element at runtime and the Base
  UI positioners set inline `style` attributes. A nonce cannot cover either.

`'unsafe-eval'` is present only because `NODE_ENV` is `development` under
`next dev`; the production value of the policy omits it.

No websocket source is listed. The development hot-reload socket is opened on
the page's own origin, which `'self'` already covers, and a local browser
session connected without a `ws:` entry.

### Supabase origin

`connect-src` has to name Supabase because the browser talks to it directly
for sign-in and data. The origin is derived from `NEXT_PUBLIC_SUPABASE_URL`,
the same public variable the app itself reads:

- An `https:` URL is accepted.
- A plain `http:` URL is accepted **only** for a loopback host (`localhost`,
  `127.0.0.1` or `[::1]`) and **only** while `NODE_ENV` is `development`, so a
  Supabase instance on the same machine can be used locally.
- A missing value, a value that is not an absolute URL, or a plain-HTTP
  non-loopback URL **throws while the config loads**. The build or the dev
  server fails loudly instead of emitting a permissive origin, or an
  `undefined` one that would silently block sign-in later.

The actual project URL is deliberately not recorded here, and no key,
environment value or credential appears in this document.

### Local verification, 21 November 2026

Checked against the local development server on loopback HTTP:

| Route    | Status | Redirect                         |
| -------- | ------ | -------------------------------- |
| `/`      | 200    | —                                |
| `/login` | 200    | —                                |
| `/staff` | 307    | `location: /login?next=%2Fstaff` |

- `Content-Security-Policy-Report-Only` was present on all three responses,
  with the same value each time.
- The enforcing `Content-Security-Policy` header was **absent** on all three.
- The other security headers listed above were present, and `X-Powered-By` was
  absent.
- Loading `/`, `/login` and `/staff` in a browser produced **no** Report-Only
  violations on these unauthenticated routes. `/staff` redirected to the login
  screen, as expected without a session.

What this does not establish is listed below; none of it has been resolved.

### Outstanding limitations

1. The observed Supabase origin was a placeholder (`example.supabase.co`), so
   the policy has never been exercised against a real Supabase project.
2. The authenticated staff area and the real sign-in flow were not tested; the
   only route covered behind the login wall was the redirect away from it.
3. Production HTTP responses were not tested. The production value of the
   policy — the one without `'unsafe-eval'` — has not been served and read
   back; only the development value was observed.
4. Report-Only mode does not block violating resources. It records them, so it
   offers no protection on its own.
5. A browser check of three unauthenticated routes does not prove complete
   application compatibility. Authenticated pages, the Supabase round trip and
   anything that shows a toast remain unobserved.

## Automated tests

`npm test` runs Node's built-in test runner against `tests/*.test.ts` with no
extra dependency. As of this update it runs 63 tests, all passing:

- `tests/route-guard.test.ts` — the navigation rules: unauthenticated staff
  visits (including the query string carried in `next`), a signed-in visitor
  never being redirected off a staff route, the login screen's decision for
  every profile state (active redirects, inactive/missing/anonymous render the
  form, an unavailable lookup renders a retry notice and no redirect), POST
  server actions left alone, `/staffish` and `/staffing` not guarded, loop
  prevention in every state, session cookies carried onto a redirect, and a
  source check that the session proxy no longer reads `profiles`.
- `tests/redirects.test.ts` — the `next` rules above, including the
  `/staffish` and control-character cases, and the login link `requireUser()`
  builds.
- `tests/rate-limit.test.ts` — limiting, per-key isolation, window expiry,
  reset, the failure-only budget, the 5,000-key ceiling, the regression test
  that a spoofed forwarding header cannot bypass the per-email limit, the
  Vercel header order and precedence, missing-address handling, rejection of
  invalid and list-valued addresses (including no fall-through from an invalid
  first header), and the missing-address cases: the per-email limit still
  refuses the sixth attempt, no shared bucket is created, and an exhausted
  client bucket still refuses a fresh email when an address is present.
- `tests/validation.test.ts` — email normalisation and rejection, empty
  password, over-long email and password, phone and name rules.
- `tests/auth-errors.test.ts` — identical messages for unknown user and wrong
  password, rate-limit detection, failure classification, the neutral retry
  message, retry-after wording.
- `tests/services.test.ts` — the public services query: active-only filter,
  ordering, and an empty list when the query fails.

## Not yet verified

These are blocked on work outside this branch. They must not be reported as
passing:

- The `profiles` table, trigger and RLS policies are merged into `develop` in
  PR #4 (`c7f7dde`) and live in `supabase/migrations/`. They have not been
  applied to a shared Supabase project, and no project is configured. The
  TH-1a contract is in `docs/pm/th-1a-contract.md`. Until the migrations are
  applied to a real project, the login success path logs a profile lookup
  failure and treats the account as unusable, so no successful sign-in can be
  demonstrated.
- No successful or failed sign-in, session refresh or logout has been run
  against a real Supabase project. The auth flow is type-checked and its
  helpers are unit tested; it is not runtime tested.
- The security headers, including the Report-Only CSP header, have been
  observed only on local `next dev` responses over loopback HTTP (21 November
  2026). They have not been observed on a live HTTPS response.
- The Vercel client-IP headers have not been observed on a real Vercel
  deployment. The extraction logic is unit tested only. The production
  rate-limit check (six wrong passwords for one account, and a valid client
  address reaching the per-client bucket) is still to be run on the live site.
- The Vercel Hobby plan is not confirmed as permitted use by the supervisor
  yet, and Hobby has no uptime guarantee.
- The enforcing CSP has not been enabled, so no page has ever been loaded under
  an enforcing policy.
- Row-level security has not been probed with the anon key.

## Supabase dashboard (not changed from here)

The pharmacy project was not available in this workspace, so these settings
are still to be confirmed in the dashboard:

- Authentication > Sign In / Providers: turn off "Allow new users to sign up".
  Email sign-in stays on.
- Authentication > Email provider: set the minimum password length to 10.
  A 3-character password should be rejected there.
- Authentication > Rate Limits: write down the limits the plan allows.
  Supabase applies its own limit on repeated sign-in attempts, and the limits
  in `src/lib/rate-limit.ts` are additional to it, not a replacement.
- Authentication > Sessions: set the session length to 8 hours if the plan
  allows it. If it does not, the report should say sessions follow the default
  refresh behaviour.
- Authentication > URL Configuration: set the Site URL and redirect URLs to
  the live address once the site is deployed.
- Table editor: every table must show row-level security enabled. A request to
  `/rest/v1/appointments` with the anon key must return no customer rows.

## Pre-launch checks still to run on the live site (Vercel)

- Confirm HTTPS and the Vercel certificate, all seven headers on the live
  response, no `X-Powered-By`, and no enforcing `Content-Security-Policy`.
- Check browser console CSP Report-Only violations on every page type.
- Confirm a real client address reaches the per-client login limit.
- Confirm preview deployments are protected and do not hold the service-role
  key unless a separate preview Supabase project exists.

- Log out and open each `/staff` address.
- Confirm all seven headers from `next.config.ts` — the six enforcement
  headers plus `Content-Security-Policy-Report-Only` — are present on the live
  HTTPS response, and that `X-Powered-By` is absent.
- Search the downloaded site files for the first ten characters of the service
  key. It must not appear.
- Confirm `git log -p` contains no real keys.
- Attempt six wrong passwords for one account and confirm the fifth attempt is
  refused with a wait time.

## Backups and pausing

Free Supabase projects can pause when they are unused. The current pause rules
were not checked in the dashboard. After deployment, a free uptime monitor
should open the public `/services` page every few minutes.

What the plan includes for backups was not checked. Agree a manual export
routine with Thamilini before handover.

### Public booking rate limiting

`src/app/(public)/book/actions.ts` limits public booking attempts by trusted
client IP using `RateLimiter` from `src/lib/rate-limit.ts`.

- Limit: 10 booking attempts per trusted IP per 10 minutes.
- The limiter counts every allowed attempt, including attempts that later fail
  validation, hit the honeypot, or cannot be saved.
- A missing or invalid client address skips IP-based limiting. No shared
  fallback bucket is used.
- The limiter is in process memory. On Vercel serverless instances it is
  best-effort: separate instances do not share memory and cold starts can reset
  it. It does not guarantee a global rate limit.
