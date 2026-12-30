# Integration guide: Athiethan

Owns: `src/app/staff/products/`, `src/app/staff/stock/`,
`src/components/products/`, `src/components/stock/`,
`src/lib/products.ts`, `src/lib/stock.ts`.

Reviewed by: Suwetha. You review: Sandeepa's pull requests.

## What will be ready for you

| Item | State |
| --- | --- |
| `requireUser()` from `@/lib/auth` | Ready with `HA-1a` |
| `getCurrentUser()` from `@/lib/auth` | Ready with `HA-1a` |
| Staff shell and sidebar | **BLOCKED** on `TH-1b` (Thamilini) |
| `products`, `stock_movements` tables | **BLOCKED** on `TH-1a` |
| Brand classes and shadcn components | **READY** on `develop` |

## How to protect your pages

Put `requireUser()` at the top of every staff page. The proxy already redirects
logged-out visitors away from `/staff`, but the server call is the rule the
Work Guide asks for, and it also rejects inactive accounts:

```tsx
import { requireUser } from '@/lib/auth'

export default async function ProductsPage() {
  const user = await requireUser()
  // ...
}
```

## Status badges

Text label always, never colour alone.

| Stock state | Colour |
| --- | --- |
| In Stock | green |
| Low Stock | amber |
| Out of Stock | red |

Use Thamilini's `StatusBadge` from `src/components/shell` once it exists,
rather than building your own.

## Please do not edit

`src/lib/supabase/**`, `src/lib/auth.ts`, `src/lib/validation.ts`,
`src/proxy.ts`, `src/app/login/**`, `src/components/auth/**`,
`src/components/shell/**`, `src/app/staff/page.tsx`, `src/app/staff/layout.tsx`,
`next.config.ts`, `.github/**`.

Build your screens inside your own folders and ask Thamilini to place a link in
the sidebar.

## Checklist before you open your pull request

- [ ] Pages in `src/app/staff/products/` and `src/app/staff/stock/`.
- [ ] Components in `src/components/products/` and `src/components/stock/`.
- [ ] `requireUser()` called on every page.
- [ ] Money as `Rs. 1,250.00`, dates as `DD/MM/YYYY`.
- [ ] Empty, loading and error states exist.
- [ ] Works at 360 px width.
- [ ] `npm run lint`, `npm run typecheck` and `npm run build` pass.
- [ ] No keys, passwords or real customer data in the diff.

## Blocked

`AT-1` can start as soon as `TH-1b` gives you the shell. `AT-2a` (stock logic)
and `AT-2b` (stock screens) need the database tables from `TH-1a`.
