import Link from 'next/link'
import { AlertTriangle, ArrowRight } from 'lucide-react'

type LowStockAlertProps = {
  count: number
  href?: string
  actionLabel?: string
}

export function LowStockAlert({
  count,
  href,
  actionLabel = 'View low stock',
}: LowStockAlertProps) {
  if (count <= 0) {
    return null
  }

  return (
    <div
      role="status"
      className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600" />

        <div>
          <h3 className="font-semibold">
            {count} {count === 1 ? 'product needs' : 'products need'} attention
          </h3>

          <p className="mt-1 text-sm text-amber-800">
            Some products are running low or are out of stock. Please review the
            stock levels and prepare an order.
          </p>
        </div>
      </div>

      {href ? (
        <Link
          href={href}
          className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-sm font-medium text-amber-900 transition-colors hover:bg-amber-100 sm:self-auto"
        >
          {actionLabel}
          <ArrowRight className="size-4" />
        </Link>
      ) : null}
    </div>
  )
}
