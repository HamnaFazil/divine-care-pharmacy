import { test } from 'node:test'
import assert from 'node:assert/strict'
import { getStockStatus } from '../src/lib/stock-status.ts'

test('zero stock is out of stock', () => {
  assert.equal(getStockStatus(0, 5), 'out_of_stock')
})

test('stock equal to reorder level is low', () => {
  assert.equal(getStockStatus(5, 5), 'low_stock')
})

test('stock above reorder level is in stock', () => {
  assert.equal(getStockStatus(6, 5), 'in_stock')
})

test('positive stock with zero reorder level is in stock', () => {
  assert.equal(getStockStatus(1, 0), 'in_stock')
})