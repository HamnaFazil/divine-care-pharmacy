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

## SA-1 implementation

The staff-only Low Stock & Order List page is in `src/app/staff/low-stock/`.
It calls `requireUser('/staff/low-stock')`, uses the server Supabase client,
sets `export const instant = false` because authentication reads request
cookies, and has no-index metadata. The route has loading and error
boundaries. Query failures and invalid stock rows produce user-facing errors;
the query helper logs failures server-side and returns generic messages.

### Stock data and status logic

`src/lib/low-stock.queries.ts` selects active rows from the authenticated
client's `public.stock_levels` view. It requests `product_id`, `name`,
`category`, `unit`, `reorder_level`, `supplier_name`, `is_active`, and
`current_stock`. It does not use a service-role client.

`src/lib/low-stock.ts` validates and maps the returned rows. Reorder levels
and stock counts must be safe integers; numeric strings are accepted for
`current_stock`. Inactive products and healthy products are omitted. Supplier
names are trimmed, with blank or null values represented as `null`. Products
are sorted out-of-stock first and then by name. Suggested quantity is
`max(2 * reorder_level - current_stock, 1)`.

The SA-1 working tree now includes `src/lib/stock-status.ts` and reuses its
`getStockStatus()` function. `deriveStockStatus()` preserves SA-1's
safe-integer validation before delegating classification, then returns
`null` for `in_stock` so healthy products stay out of the low-stock list.
Focused tests cover `in_stock`, `low_stock`, and `out_of_stock`.

The matching TH-1a migration defines `stock_levels` as an invoker-secured
view, aggregates signed stock movements into `current_stock`, includes
`supplier_name`, and grants authenticated users select access. The shared
database was not queried for this verification.

### Staff workflow

`src/components/low-stock/low-stock-client.tsx` shows attention, out-of-stock,
low-stock, and selected-for-order counts. Staff can search product and
supplier names, filter by status and supplier, select products, and adjust
order quantities. Selections hidden by filters remain selected and are
included in the generated list. Supplier filter values distinguish named
suppliers from the no-supplier option.

`src/components/low-stock/low-stock-table.tsx` displays stock, reorder level,
shortfall, supplier, textual status labels, and editable quantities. The
order list groups selected products by supplier, can be copied as text or
printed, and identifies products without a supplier. It is generated in the
browser and does not persist orders or update stock.

No development preview, mock-data branch, or mock-data module remains in the
SA-1 page/data path.

### Integration and verification status

- **TH-1b:** The staff shell/sidebar is not in the current integrated
  worktree. The TH-1b branch has a Low Stock navigation item, currently
  disabled; enable it when integrating the shell and SA-1 page. Its layout
  also calls `requireUser()`, so confirm with the shell owner whether to keep
  the page-level check or avoid a duplicate auth lookup after integration.
- **AT-2a:** The shared status module is present in the SA-1 working tree and
  is used by SA-1. This local integration does not mean the full AT-2a branch
  or PR has been merged. Confirm the final stock-data contract before
  treating the dependency as complete.

Latest local verification after shared-helper integration:

| Check | Result |
| --- | --- |
| Focused SA-1, order-list, and stock-status tests | 19 passed, 0 failed. Covers the three shared classifications and SA-1 filtering behavior. |
| `npm run typecheck` | Passed. |
| `npm run lint` | Passed with 0 errors and 4 existing unrelated warnings. |
| Scoped Prettier check | Passed. |

Earlier, before the shared-helper integration, the full `npm test` suite
passed with 79 tests and `npm run build` passed. Those commands were not
rerun after the helper integration. No live Supabase query or shared-project
RLS probe was performed. No browser/device-width test was performed, so the
360 px checklist item remains unverified.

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
