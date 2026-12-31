# Integration guide: Sandeepa

Owns: `src/app/staff/low-stock/`, `src/components/low-stock/`,
`src/lib/order-list.ts`. Also owns `docs/` test-plan and poster material, and
reviews Thamilini's pull requests.

Reviewed by: Athiethan. You review: Thamilini's pull requests.

## What will be ready for you

| Item | State |
| --- | --- |
| `requireUser()` from `@/lib/auth` | Ready with `HA-1a` |
| Staff shell and sidebar | **BLOCKED** on `TH-1b` (Thamilini) |
| Products and stock data from Athiethan | **BLOCKED** on `AT-2a` |
| Brand classes and shadcn components | **READY** on `develop` |

## How to protect your page

```tsx
import { requireUser } from '@/lib/auth'

export default async function LowStockPage() {
  const user = await requireUser()
  // ...
}
```

## Logging test findings

You log test findings as GitHub issues. The labels the team agreed are `bug`,
`blocked`, `question` and `docs`. Include the page, the steps you took, what
you expected and what happened. Note the width and the browser when the problem
is visual.

## Please do not edit

`src/lib/supabase/**`, `src/lib/auth.ts`, `src/lib/validation.ts`,
`src/proxy.ts`, `src/app/login/**`, `src/components/auth/**`,
`src/app/staff/layout.tsx`, `src/app/staff/page.tsx`, `next.config.ts`,
`.github/**`, and anything under `supabase/` (that is Thamilini's).

## Checklist before you open your pull request

- [ ] Page in `src/app/staff/low-stock/`, components in
      `src/components/low-stock/`.
- [ ] `requireUser()` called on the page.
- [ ] Status labels carry text, not colour alone.
- [ ] Empty, loading and error states exist.
- [ ] Works at 360 px width.
- [ ] `npm run lint`, `npm run typecheck` and `npm run build` pass.
- [ ] No keys, passwords or real customer data in the diff.

## Blocked

`SA-1-low-stock-order-list` needs `AT-2a` (stock levels) and `TH-1b` (shell).
`SA-2` needs the live deployment from `HA-3`.

## Note on branch order

`feature/SA-1-low-stock-order-list` already exists on GitHub, but its
dependencies (`AT-2a` and `TH-1b`) are not merged yet. Please keep the branch
but do not open the pull request until both are on `develop`; otherwise the
review will be against missing tables and a missing shell.
