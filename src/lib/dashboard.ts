/** Pure helpers for the staff dashboard summary cards. */

export type StockRow = {
  product_id?: string | null
  current_stock?: number | null
  reorder_level?: number | null
  is_active?: boolean | null
}

export type StockCounts = {
  lowStock: number
  outOfStock: number
}

export type DashboardCounts = {
  today: string
  todayAppointments: number
  pendingAppointments: number
  lowStock: number
  outOfStock: number
}

export type DashboardCard = {
  key: 'today' | 'pending' | 'low-stock' | 'out-of-stock'
  title: string
  value: number
  description: string
  href?: string
}

/**
 * Counts active products that need attention.
 *
 * Out of stock means current stock is zero (or less). Low stock means stock
 * is above zero and at or below the product's reorder level. We do not count
 * zero-stock products as low stock twice.
 */
export function countStockLevels(rows: StockRow[]): StockCounts {
  let lowStock = 0
  let outOfStock = 0

  for (const row of rows) {
    if (row.is_active === false) continue

    const stock = Number(row.current_stock ?? 0)
    const reorderLevel = Number(row.reorder_level ?? 0)

    if (stock <= 0) {
      outOfStock += 1
    } else if (stock <= reorderLevel) {
      lowStock += 1
    }
  }

  return { lowStock, outOfStock }
}

/**
 * Builds the four dashboard cards in Work Guide order. Only cards with an
 * existing destination get a link. Low stock and out of stock stay unlinked
 * until their pages exist.
 */
export function buildDashboardCards(counts: DashboardCounts): DashboardCard[] {
  const todayLink = `/staff/appointments?date=${encodeURIComponent(counts.today)}`

  return [
    {
      key: 'today',
      title: "Today's Appointments",
      value: counts.todayAppointments,
      description: 'Bookings scheduled for today in Asia/Colombo.',
      href: todayLink,
    },
    {
      key: 'pending',
      title: 'Pending Appointments',
      value: counts.pendingAppointments,
      description: 'Bookings still waiting for confirmation.',
      href: '/staff/appointments?status=pending',
    },
    {
      key: 'low-stock',
      title: 'Low Stock Items',
      value: counts.lowStock,
      description: 'Active products at or below their reorder level.',
    },
    {
      key: 'out-of-stock',
      title: 'Out of Stock',
      value: counts.outOfStock,
      description: 'Active products with zero stock available.',
    },
  ]
}
