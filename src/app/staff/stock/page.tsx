import Link from 'next/link'
import { Suspense } from 'react'
import { requireUser } from '@/lib/auth'
import { getStockLevels, type StockStatus } from '@/lib/stock'
import { StatusBadge } from '@/components/shell/StatusBadge'
import RecentChanges from '@/components/stock/RecentChanges'
import StockMovementDialog from '@/components/stock/StockMovementDialog'
import {
  filterStockRows,
  loadStockScreen,
} from './stock-screen-state'

export const instant = false

type PageProps = {
  searchParams: Promise<{
    status?: string
    q?: string
  }>
}

const statuses: {
  value: StockStatus
  label: string
}[] = [
  { value: 'in_stock', label: 'In Stock' },
  { value: 'low_stock', label: 'Low Stock' },
  { value: 'out_of_stock', label: 'Out of Stock' },
]

async function StockContent({ searchParams }: PageProps) {
  await requireUser('/staff/stock')

  const params = await searchParams
  const q = (params.q ?? '').trim()

  const status = statuses.some(
    (item) => item.value === params.status,
  )
    ? params.status ?? ''
    : ''

  function statusUrl(nextStatus: string) {
    const query = new URLSearchParams()

    if (nextStatus) query.set('status', nextStatus)
    if (q) query.set('q', q)

    const suffix = query.toString()

    return suffix
      ? `/staff/stock?${suffix}`
      : '/staff/stock'
  }

  const result = await loadStockScreen(getStockLevels)

  if (!result.ok) {
    return (
      <section className="space-y-3 p-4 md:p-6">
        <h1 className="text-2xl font-semibold">
          Stock
        </h1>

        <p role="alert" className="text-red-700">
          Could not load stock. Please try again.
        </p>

        <Link
          href={statusUrl(status)}
          className="inline-block rounded border px-4 py-2"
        >
          Retry
        </Link>
      </section>
    )
  }

  const products = result.products
  const filtered = filterStockRows(products, status, q)

  return (
    <section className="min-w-0 space-y-6 p-4 md:p-6">
      <h1 className="text-2xl font-semibold">
        Stock
      </h1>

      <div className="flex flex-wrap gap-3">
        <Link
          href={statusUrl('')}
          className="rounded-full border px-4 py-2"
        >
          All
        </Link>

        {statuses.map((item) => (
          <Link
            key={item.value}
            href={statusUrl(item.value)}
            className={`rounded-full border px-4 py-2 ${
              status === item.value
                ? 'ring-2 ring-current'
                : ''
            }`}
          >
            {item.label} (
            {
              products.filter(
                (product) => product.status === item.value,
              ).length
            }
            )
          </Link>
        ))}
      </div>

      <form
        action="/staff/stock"
        method="get"
        className="flex flex-wrap gap-2"
      >
        {status && (
          <input
            type="hidden"
            name="status"
            value={status}
          />
        )}

        <label
          htmlFor="stock-search"
          className="sr-only"
        >
          Search products
        </label>

        <input
          id="stock-search"
          name="q"
          defaultValue={q}
          placeholder="Search products"
          className="min-w-0 rounded border px-3 py-2"
        />

        <button
          type="submit"
          className="rounded border px-4 py-2"
        >
          Search
        </button>
      </form>

      {filtered.length === 0 ? (
        <div className="rounded border p-6">
          {products.length === 0 ? (
            <p>
              No products yet.{' '}
              <Link
                href="/staff/products"
                className="underline"
              >
                Add products first.
              </Link>
            </p>
          ) : (
            <p>No products match your filters.</p>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto rounded border">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b">
                <th className="p-3">Product</th>
                <th className="p-3">Category</th>
                <th className="p-3">Current stock</th>
                <th className="p-3">Reorder level</th>
                <th className="p-3">Status</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>

            <tbody>
              {filtered.map((product) => (
                <tr
                  key={product.productId}
                  className="border-b"
                >
                  <td className="p-3">
                    {product.name}
                  </td>

                  <td className="p-3">
                    {product.category}
                  </td>

                  <td className="p-3">
                    {product.currentStock} {product.unit}
                  </td>

                  <td className="p-3">
                    {product.reorderLevel}
                  </td>

                  <td className="p-3">
                    <StatusBadge
                      kind="stock"
                      status={product.status}
                    />
                  </td>

                  <td className="space-y-2 p-3">
                    <StockMovementDialog
                      productId={product.productId}
                      productName={product.name}
                      initialType="stock_in"
                    />

                    <StockMovementDialog
                      productId={product.productId}
                      productName={product.name}
                      initialType="stock_out"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Suspense fallback={<p>Loading recent changes...</p>}>
        <RecentChanges />
      </Suspense>
    </section>
  )
}

export default function StockPage(props: PageProps) {
  return (
    <Suspense fallback={<p className="p-6">Loading stock...</p>}>
      <StockContent {...props} />
    </Suspense>
  )
}