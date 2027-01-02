import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  groupBySupplier,
  orderListToText,
  suggestQuantity,
  type OrderLine,
} from '../src/lib/order-list.ts'

test('suggestQuantity calculates double reorder level minus current stock', () => {
  assert.equal(suggestQuantity(20, 5), 35)
  assert.equal(suggestQuantity(10, 0), 20)
  assert.equal(suggestQuantity(10, 10), 10)
})

test('suggestQuantity handles zero reorder level and negative stock', () => {
  assert.equal(suggestQuantity(0, 0), 1)
  assert.equal(suggestQuantity(10, -3), 23)
  assert.equal(suggestQuantity(0, -4), 4)
})

test('suggestQuantity never returns less than 1', () => {
  assert.equal(suggestQuantity(5, 10), 1)
  assert.equal(suggestQuantity(5, 50), 1)
  assert.equal(suggestQuantity(0, 3), 1)
})

test('groupBySupplier groups items by trimmed supplier name and preserves order', () => {
  const lines: OrderLine[] = [
    {
      productId: 'p1',
      name: 'Paracetamol 500mg',
      unit: 'strip',
      supplierName: 'Lanka Pharma',
      quantity: 20,
    },
    {
      productId: 'p2',
      name: 'Cough Syrup',
      unit: 'bottle',
      supplierName: 'Northern Medical',
      quantity: 8,
    },
    {
      productId: 'p3',
      name: 'Amoxicillin 500mg',
      unit: 'strip',
      supplierName: '  Lanka Pharma  ',
      quantity: 15,
    },
  ]

  const groups = groupBySupplier(lines)

  assert.equal(groups.length, 2)
  assert.equal(groups[0]?.supplier, 'Lanka Pharma')
  assert.deepEqual(
    groups[0]?.lines.map((line) => line.productId),
    ['p1', 'p3'],
  )
  assert.equal(groups[1]?.supplier, 'Northern Medical')
  assert.deepEqual(
    groups[1]?.lines.map((line) => line.productId),
    ['p2'],
  )
})

test('groupBySupplier places null, empty, and whitespace-only suppliers under No supplier set', () => {
  const lines: OrderLine[] = [
    {
      productId: 'p1',
      name: 'Vitamin C',
      unit: 'bottle',
      supplierName: null,
      quantity: 10,
    },
    {
      productId: 'p2',
      name: 'Gauze Bandage',
      unit: 'piece',
      supplierName: '',
      quantity: 5,
    },
    {
      productId: 'p3',
      name: 'Medical Tape',
      unit: 'box',
      supplierName: '   ',
      quantity: 4,
    },
  ]

  const groups = groupBySupplier(lines)

  assert.equal(groups.length, 1)
  assert.equal(groups[0]?.supplier, 'No supplier set')
  assert.equal(groups[0]?.lines.length, 3)
})

test('groupBySupplier returns an empty array for empty input', () => {
  assert.deepEqual(groupBySupplier([]), [])
})

test('orderListToText formats multiple supplier groups separated by a blank line', () => {
  const groups = groupBySupplier([
    {
      productId: 'p1',
      name: 'Paracetamol 500mg',
      unit: 'strip',
      supplierName: 'Lanka Pharma',
      quantity: 20,
    },
    {
      productId: 'p2',
      name: 'Amoxicillin 500mg',
      unit: 'strip',
      supplierName: 'Lanka Pharma',
      quantity: 12,
    },
    {
      productId: 'p3',
      name: 'Vitamin C',
      unit: 'bottle',
      supplierName: null,
      quantity: 6,
    },
  ])

  const expected = [
    'Order for Lanka Pharma - 2027-01-02',
    '- Paracetamol 500mg: 20 strip',
    '- Amoxicillin 500mg: 12 strip',
    '',
    'Order for No supplier set - 2027-01-02',
    '- Vitamin C: 6 bottle',
  ].join('\n')

  assert.equal(orderListToText(groups, '2027-01-02'), expected)
})

test('orderListToText returns an empty string when there are no groups', () => {
  assert.equal(orderListToText([], '2027-01-02'), '')
})
