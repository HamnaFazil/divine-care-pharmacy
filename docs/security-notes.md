# Security notes

These notes record what the application enforces in code, and which Supabase
dashboard settings still have to be confirmed by someone with access to the
project. They were not changed from this repository.

## Enforced in the app

- Logged-out visitors who open any `/staff` address are sent to
  `/login?next=<path>`. `requireUser()` also sends inactive profiles to
  `/login`.
- Login uses `getUser()`, not `getSession()`.
- A wrong email and a wrong password return the same message: "Invalid email
  or password".
- An inactive profile is signed out and shown: "This account is inactive.
  Please contact the owner."
- When Supabase reports a rate limit, the login page shows: "Too many
  attempts. Please wait a few minutes and try again."
- The `next` value is used only when it starts with `/staff`. Any other value,
  including another website, sends the person to `/staff`.
- The service-role client lives in `src/lib/supabase/admin.ts`, imports
  `server-only`, and does not persist a session. It must not be imported into
  browser components.
- Every response sets `X-Frame-Options`, `X-Content-Type-Options`,
  `Referrer-Policy`, and `Permissions-Policy`.
- Shared phone, name, and email rules live in `src/lib/validation.ts`.

## Supabase dashboard (not changed from here)

The pharmacy project was not available in this workspace, so these settings
are still to be confirmed in the dashboard:

- Authentication > Sign In / Providers: turn off "Allow new users to sign up".
  Email sign-in stays on.
- Authentication > Email provider: set the minimum password length to 10.
  A 3-character password should be rejected there.
- Authentication > Rate Limits: write down the limits the plan allows.
  Supabase applies its own limit on repeated sign-in attempts.
- Authentication > Sessions: set the session length to 8 hours if the plan
  allows it. If it does not, the report should say sessions follow the default
  refresh behaviour.
- Authentication > URL Configuration: set the Site URL and redirect URLs to
  the live address once the site is deployed.
- Table editor: every table must show row-level security enabled. A request to
  `/rest/v1/appointments` with the anon key must return no customer rows.

## Pre-launch checks still to run on the live site

- Log out and open each `/staff` address.
- Search the downloaded site files for the first ten characters of the service
  key. It must not appear.
- Confirm `git log -p` contains no real keys.
- Confirm the four security headers are present on the live HTTPS response.

## Backups and pausing

Free Supabase projects can pause when they are unused. The current pause rules
were not checked in the dashboard. After deployment, a free uptime monitor
should open the public `/services` page every few minutes.

What the plan includes for backups was not checked. Agree a manual export
routine with Thamilini before handover.
