# Deployment and handover

## Host

Use Netlify on the free plan. The work guide names Netlify as the simpler
choice for Next.js. Vercel's free plan is not for a business site. Cloudflare
Pages is allowed, but it needs an extra Next.js adapter.

Before creating the site, read Netlify's current terms and confirm a community
pharmacy site is allowed. If that is unclear, ask the supervisor.

The site is not deployed yet. This repository does not include a host account,
the production environment values, or the Supabase project.

## Deploy

1. Create the Netlify account and choose Import from Git.
2. Select `divine-care-pharmacy`.
3. Set the production branch to `main`.
4. Build command: `npm run build`. Let Netlify detect Next.js.
5. Add these environment variables (the same names as `.env.example`):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_SITE_URL` set to the live address, including `https://`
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

## Live test

On a phone, over HTTPS (the padlock):

- Book an appointment from the public pages.
- Log in as staff.
- Confirm a booking.
- Add stock.
- Open the low-stock order list.
- Confirm the four security headers from `next.config.ts` are on a live
  response.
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
