
import { AlertTriangle } from 'lucide-react'

type LowStockAlertProps = {
  count: number
}

export function LowStockAlert({ count }: LowStockAlertProps) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
      <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600" />

      <div>
        <h3 className="font-semibold">
          {count} {count === 1 ? 'product needs' : 'products need'} attention
        </h3>

        <p className="mt-1 text-sm text-amber-800">
          Some products are running low or are out of stock.
          Please review the stock levels and prepare an order.
        </p>
      </div>
    </div>
  )
}
