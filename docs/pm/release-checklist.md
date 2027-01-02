# Release checklist and merge order

Owner: Hamna (Project Manager). Reviewed by: Thamilini.

## Merge order

A branch may only be merged after everything in its "Needs" column is already
on `develop`. Reviewers come from the Work Guide.

### Iteration 4

| Branch | Owner | Needs | Reviewer |
| --- | --- | --- | --- |
| `feature/TH-1a-database` | Thamilini | Part A done | Sandeepa |
| `feature/HA-1a-auth-helpers` | Hamna | Part A, TH-1a | Thamilini |
| `feature/HA-1b-login-page` | Hamna | HA-1a | Thamilini |
| `feature/TH-1b-app-shell` | Thamilini | HA-1a, HA-1b | Sandeepa |
| `feature/SU-1-public-pages` | Suwetha | TH-1a, HA-1a | Hamna |
| `feature/AT-1-products` | Athiethan | TH-1a, TH-1b | Suwetha |

### Iteration 5

| Branch | Owner | Needs | Reviewer |
| --- | --- | --- | --- |
| `feature/SU-2a-slots-booking-action` | Suwetha | SU-1, TH-1b | Hamna |
| `feature/SU-2b-booking-steps` | Suwetha | SU-2a | Hamna |
| `feature/HA-2-security` | Hamna | HA-1b | Thamilini |
| `feature/AT-2a-stock-logic` | Athiethan | AT-1 | Suwetha |
| `feature/AT-2b-stock-screens` | Athiethan | AT-2a, TH-1b | Suwetha |
| `feature/TH-2-staff-appointments` | Thamilini | TH-1b, SU-2a | Sandeepa |
| `feature/TH-3-dashboard` | Thamilini | TH-2, AT-2a | Sandeepa |
| `feature/SA-1-low-stock-order-list` | Sandeepa | AT-2a, TH-1b | Athiethan |

### Iteration 6

| Branch | Owner | Needs | Reviewer |
| --- | --- | --- | --- |
| `feature/HA-3-deployment` | Hamna | All Iteration 5 branches merged | Thamilini |
| `feature/SU-3-qr-poster` | Suwetha | HA-3 (live address) | Hamna |
| `feature/SA-2-owner-guide-testing` | Sandeepa | HA-3 | Athiethan |

Reviewer rotation: Hamna is reviewed by Thamilini, Suwetha by Hamna,
Athiethan by Suwetha, Sandeepa by Athiethan, Thamilini by Sandeepa. Nobody
approves their own pull request.

## Before opening any pull request

- [ ] Branch is named `feature/<ID>-<short-name>` and was created from `develop`.
- [ ] Latest `develop` is merged into the branch.
- [ ] `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` all
      pass locally. Node.js 24 is used locally (`engines.node` is `24.x`).
- [ ] The pull request template is filled in and every checklist box is ticked.
- [ ] Reviewer from the table above is assigned.
- [ ] Only files the author owns are changed.
- [ ] No keys, passwords or real customer data are in the diff.
- [ ] A migration change (if any) is Thamilini's and starts with a timestamp.

## Opening and merging

1. Push the branch, then use **Compare and pull request** with base `develop`.
2. Title: `<ID>: short description`.
3. Fix review comments with new commits on the same branch.
4. After approval and green checks, the author clicks **Squash and merge**, then
   deletes the head branch manually. GitHub automatic head-branch deletion is
   disabled on this repository.
5. Return to `develop` and pull.

## Release pull request at the end of an iteration

1. In Jira, confirm every task for the iteration is Done and every branch is
   merged and deleted.
2. GitHub: **New pull request**, base `main`, compare `develop`.
   Title: `Release: Iteration 4` (or 5, 6). List the merged tasks in the
   description.
3. Thamilini approves. Use **Create a merge commit** for this pull request, not
   squash.
4. After the merge, tag the release:

```sh
git checkout main
git pull
git tag iteration-4
git push origin iteration-4
git checkout develop
```

5. Announce that the iteration is closed and that the next one starts from
   `develop`.

Release status: no iteration release has been made and no `iteration-*` tag exists. PR #1 merged `develop` into `main`; PR #2 and PR #5 are merged into `develop`. TH-1a (PR #4), SU-1 (PR #6) and AT-1 (PR #3) are also merged into `develop`; `develop` is at `37f4549`. Open PRs are #7 (TH-1b), #8 (TH-3) and #9 (AT-1 tests). The only tag is `wip-pre-split`. It exists in the local clone only and is not on the remote repository. It is a working tag, not a release tag.

## Hosting plan: Vercel Hobby

- The intended host is **Vercel on the Hobby (free) plan**, because this is a
  university project with limited funding. No paid service or subscription is
  planned.
- Hobby is limited to personal, non-commercial use under Vercel's Terms of
  Service. Do not assume pharmacy business operations are permitted under
  Hobby. **The supervisor must confirm permitted use before any deployment.**
- Hobby has fixed monthly usage limits and no uptime guarantee. Vercel can
  pause or restrict a project that exceeds fair use, and may change Hobby
  limits. Do not promise availability. Do not plan around Pro-only features.
- `docs/deployment.md` holds the host, build, environment, region, monitoring
  and rollback details.

## Vercel preparation status (2 January 2027)

Completed on `feature/HA-3-deployment`, based on `develop` at `37f4549` (not
pushed yet, not deployed):

- [x] Node.js 24 pinned in `package.json` (`engines.node: "24.x"`) and in the
      GitHub Actions workflow (`node-version: "24"`).
- [x] Login rate limiter reads the client address from Vercel's documented
      headers (`x-vercel-forwarded-for`, `x-real-ip`, `x-forwarded-for`) and
      rejects invalid or list values. The Netlify header is no longer read.
- [x] Unit tests for IP extraction, missing IP and invalid IP handling.
- [x] `docs/deployment.md` rewritten for Vercel Hobby.
- [x] `docs/security-notes.md` and this checklist updated for Vercel.
- [x] `npm test` (63 tests), `npm run typecheck` and `npm run lint` pass.
- [x] Production build (`npm run build`) passes with dummy build-time
      environment values, without reading `.env.local`.

Waiting for the shared Supabase database:

- [x] PR #4 (TH-1a) merged into `develop` (merge commit `c7f7dde`).
- [ ] TH-1a migrations in `supabase/migrations/` applied to the shared Supabase
      project (Thamilini).
- [ ] Shared Supabase project created; auth dashboard settings applied; a real
      staff user created.
- [ ] SU-1 is merged (PR #6, merge commit `0ef596f`); `src/lib/services.ts`
      reads active services from Supabase. SU-2a and SU-2b are not merged yet:
      connect the booking slots, action and five-step flow to Supabase, add the
      `/book` route, and test the full booking journey.
- [ ] Confirm the function region after the Supabase region is known.
- [ ] Preview database safety rule agreed (no production service-role key in
      Preview scope unless a separate preview project exists).

Waiting for actual deployment (none yet):

- [ ] Supervisor confirms Vercel Hobby permitted use.
- [ ] Vercel project created and repository connected; production branch set
      to `main`.
- [ ] Production environment variables set in Vercel; `NEXT_PUBLIC_SITE_URL`
      set to the live HTTPS origin.
- [ ] Supabase Auth Site URL and redirect URLs set to the live origin.
- [ ] Release pull request `develop` → `main` merged as a merge commit; release
      tag created.
- [ ] Live checks run and written down (`docs/deployment.md` and
      `docs/security-notes.md`).

## Weekly routine

- [ ] Hold the weekly check-in; Suwetha runs it as Sprint Master.
- [ ] Update Jira afterwards.
- [ ] List open pull requests. Chase anything waiting more than two days.
- [ ] Re-read the merge order table above; nobody should be blocked by an
      unmerged dependency.
- [ ] Check free-plan limits for Supabase, the AI tool and the host; warn the
      team early.

## Production verification requirements (after deployment)

A task is not "done" until these are observed on the live HTTPS site and
recorded in `docs/security-notes.md`:

- HTTPS works and the Vercel certificate is valid.
- All seven headers from `next.config.ts` are present; `X-Powered-By` is
  absent; no enforcing `Content-Security-Policy` is sent; the live policy has
  no `'unsafe-eval'`.
- CSP Report-Only violations are checked in the browser console; CSP is still
  Report-Only, not enforced.
- Staff sign-in, session refresh on `/staff`, a failed sign-in beyond the
  limit (with a wait time), and logout all work.
- A valid client address reaches the per-client login limit on Vercel.
- Booking, stock and low-stock screens work against the shared Supabase
  project; RLS blocks anon reads of customer rows.
- Downloaded site files contain no part of the service key.

## Release and rollback requirements

- Release only through the `develop` → `main` release pull request (merge
  commit, not squash), after CI passes and the reviewer approves.
- Tag each release (`iteration-*`) only after the merge and a healthy Vercel
  production deployment.
- Rollback: use Vercel's rollback to the previous production deployment (the
  Hobby option), or revert the release merge on `main`. A Vercel rollback does
  not roll back Supabase; migration fixes are Thamilini's and must be planned
  before release. Free Supabase has no point-in-time recovery.
- Record any rollback and tell the supervisor.

## Open blockers to record in Jira

| Blocker | Effect |
| --- | --- |
| `TH-1a` migrations are merged in PR #4 but not applied to a shared Supabase project | `profiles` and RLS do not exist in a live database yet. Nobody can test login, RLS or staff screens against a real database until Thamilini applies the migrations. |
| Supervisor has not confirmed Vercel Hobby permitted use | No deployment should happen until Hobby's non-commercial terms are accepted by the supervisor, or another host or plan is chosen. |
| Vercel project and production values do not exist | Nothing is deployed. Environment variables, region and Supabase Auth URLs cannot be set yet. |
| No shared `.env.local` values | The app cannot be run with a real Supabase project. |
| `AT-1` follow-up tests are in open PR #9 | Athiethan's `feature/AT-1-products` branch has two test commits after PR #3. Suwetha handles the review. |
| Iteration 5 branches are not merged | HA-2 is merged through PR #5; SU-1 and TH-1a are also merged. Open PRs: TH-1b (#7), TH-3 (#8) and AT-1 tests (#9). Branches without a PR yet: SU-2a, SU-2b, SU-3, SA-1 and TH-2. AT-2a and AT-2b have no branch yet. HA-3 deployment stays blocked until all Iteration 5 work merges. |
| `main` is behind `develop` | `main` only contains PR #1. The next release pull request (`develop` → `main`) is `Release: Iteration 6`, after all Iteration 5 branches are merged. |

## Honesty rule for the final report

A task is only "done" when its behaviour has actually been checked and the
result written down. Where a database, an account or a host was unavailable,
the report must say **blocked** and name what was missing. Never record an
untested feature as passing.
