import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  buildDashboardCards,
  countStockLevels,
  type StockRow,
} from '../src/lib/dashboard.ts'

test('stock counts use the reorder threshold and exclude inactive products', () => {
  const rows: StockRow[] = [
    { is_active: true, current_stock: 0, reorder_level: 5 },
    { is_active: true, current_stock: -1, reorder_level: 5 },
    { is_active: true, current_stock: 1, reorder_level: 5 },
    { is_active: true, current_stock: 5, reorder_level: 5 },
    { is_active: true, current_stock: 6, reorder_level: 5 },
    { is_active: true, current_stock: 5, reorder_level: 0 },
    { is_active: false, current_stock: 0, reorder_level: 5 },
    { is_active: false, current_stock: 2, reorder_level: 5 },
    { is_active: true, current_stock: null, reorder_level: null },
  ]

  const counts = countStockLevels(rows)

  assert.deepEqual(counts, { lowStock: 2, outOfStock: 3 })
})

test('stock counts handle an empty list', () => {
  assert.deepEqual(countStockLevels([]), { lowStock: 0, outOfStock: 0 })
})

test('dashboard has exactly four cards and only links existing pages', () => {
  const cards = buildDashboardCards({
    today: '2027-01-02',
    todayAppointments: 3,
    pendingAppointments: 2,
    lowStock: 4,
    outOfStock: 1,
  })

  assert.equal(cards.length, 4)
  assert.deepEqual(
    cards.map((card) => card.title),
    [
      "Today's Appointments",
      'Pending Appointments',
      'Low Stock Items',
      'Out of Stock',
    ],
  )
  assert.deepEqual(
    cards.map((card) => card.value),
    [3, 2, 4, 1],
  )
  assert.equal(cards[0].href, '/staff/appointments?date=2027-01-02')
  assert.equal(cards[1].href, '/staff/appointments?status=pending')
  assert.equal(cards[2].href, undefined)
  assert.equal(cards[3].href, undefined)
})

test('dashboard cards show zero counts without broken links', () => {
  const cards = buildDashboardCards({
    today: '2027-12-31',
    todayAppointments: 0,
    pendingAppointments: 0,
    lowStock: 0,
    outOfStock: 0,
  })

  assert.ok(cards.every((card) => card.value === 0))
  assert.equal(cards[0].href, '/staff/appointments?date=2027-12-31')
  assert.equal(cards[1].href, '/staff/appointments?status=pending')
  assert.equal(cards[2].href, undefined)
  assert.equal(cards[3].href, undefined)
})
