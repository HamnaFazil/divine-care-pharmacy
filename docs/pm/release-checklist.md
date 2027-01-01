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
- [ ] `npm run lint`, `npm run typecheck` and `npm run build` all pass locally.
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
   deletes the branch.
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

Current tags in the repository: **none yet**. No release has been made.

## Weekly routine

- [ ] Hold the weekly check-in; Suwetha runs it as Sprint Master.
- [ ] Update Jira afterwards.
- [ ] List open pull requests. Chase anything waiting more than two days.
- [ ] Re-read the merge order table above; nobody should be blocked by an
      unmerged dependency.
- [ ] Check free-plan limits for Supabase, the AI tool and the host; warn the
      team early.

## Open blockers to record in Jira

| Blocker | Effect |
| --- | --- |
| `TH-1a` migration missing from the repository | Nobody can test login, RLS or any staff screen against a real database. |
| No shared `.env.local` values | The app cannot be run with a real Supabase project. |
| `docs/clone-url` branch is unmerged | Contains a small README clone-instruction fix; needs a review, not deletion. |
| `main` holds only the initial commit | The first release pull request will be large; decide with Thamilini what `main` should represent. |

## Honesty rule for the final report

A task is only "done" when its behaviour has actually been checked and the
result written down. Where a database, an account or a host was unavailable,
the report must say **blocked** and name what was missing. Never record an
untested feature as passing.
