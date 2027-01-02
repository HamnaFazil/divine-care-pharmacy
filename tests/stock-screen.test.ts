import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  filterStockRows,
  loadStockScreen,
} from '../src/app/staff/stock/stock-screen-state.ts'

const products = [
  { name: 'Test Tablet', status: 'in_stock' },
  { name: 'Test Bottle', status: 'low_stock' },
  { name: 'Test Pack', status: 'out_of_stock' },
]

test('filters by status', () => {
  assert.deepEqual(
    filterStockRows(products, 'low_stock', ''),
    [products[1]],
  )
})

test('search ignores case and spaces', () => {
  assert.deepEqual(
    filterStockRows(products, '', '  TABLET  '),
    [products[0]],
  )
})

test('empty stock loads successfully', async () => {
  assert.deepEqual(
    await loadStockScreen(async () => []),
    { ok: true, products: [] },
  )
})

test('loading failure returns an error state', async () => {
  const result = await loadStockScreen(async () => {
    throw new Error('Database unavailable')
  })

  assert.deepEqual(result, { ok: false })
})