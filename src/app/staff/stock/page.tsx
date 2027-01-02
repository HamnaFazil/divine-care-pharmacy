import Link from 'next/link'
import { Suspense } from 'react'
import { requireUser } from '@/lib/auth'
import { getStockLevels, type StockStatus } from '@/lib/stock'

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

const badgeClasses: Record<StockStatus, string> = {
  in_stock: 'bg-green-100 text-green-800',
  low_stock: 'bg-amber-100 text-amber-800',
  out_of_stock: 'bg-red-100 text-red-800',
}

async function StockContent({ searchParams }: PageProps) {
  await requireUser('/staff/stock')

  const params = await searchParams
  const q = (params.q ?? '').trim()
  const status = statuses.some(
    (item) => item.value === params.status,
  )
    ? params.status
    : ''

  const products = await getStockLevels()

  const filtered = products.filter((product) => {
    const matchesStatus = !status || product.status === status
    const matchesSearch = product.name
      .toLowerCase()
      .includes(q.toLowerCase())

    return matchesStatus && matchesSearch
  })

  function statusUrl(nextStatus: string) {
    const query = new URLSearchParams()

    if (nextStatus) query.set('status', nextStatus)
    if (q) query.set('q', q)

    const suffix = query.toString()
    return suffix ? `/staff/stock?${suffix}` : '/staff/stock'
  }

  return (
    <section className="min-w-0 space-y-6 p-4 md:p-6">
      <h1 className="text-2xl font-semibold">Stock</h1>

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
            className={`rounded-full px-4 py-2 ${badgeClasses[item.value]} ${
              status === item.value ? 'ring-2 ring-current' : ''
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
          <input type="hidden" name="status" value={status} />
        )}

        <label htmlFor="stock-search" className="sr-only">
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
              </tr>
            </thead>

            <tbody>
              {filtered.map((product) => (
                <tr
                  key={product.productId}
                  className="border-b"
                >
                  <td className="p-3">{product.name}</td>
                  <td className="p-3">{product.category}</td>
                  <td className="p-3">
                    {product.currentStock} {product.unit}
                  </td>
                  <td className="p-3">
                    {product.reorderLevel}
                  </td>
                  <td className="p-3">
                    <span
                      className={`rounded-full px-3 py-1 ${badgeClasses[product.status]}`}
                    >
                      {
                        statuses.find(
                          (item) => item.value === product.status,
                        )?.label
                      }
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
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