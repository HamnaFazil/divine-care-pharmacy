import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  deriveStockStatus,
  mapStockLevelToLowStockProduct,
  mapStockLevelsToLowStockProducts,
  normalizeSupplierName,
  type StockLevelRow,
} from '../src/lib/low-stock.ts'

function makeRow(overrides: Partial<StockLevelRow> = {}): StockLevelRow {
  return {
    product_id: 'prod-1',
    name: 'Paracetamol 500mg',
    category: 'Medicines',
    unit: 'strip',
    reorder_level: 10,
    supplier_name: 'Lanka Pharma',
    is_active: true,
    current_stock: 4,
    ...overrides,
  }
}

test('normalizeSupplierName trims valid names and converts nullish or blank values to null', () => {
  assert.equal(normalizeSupplierName('Lanka Pharma'), 'Lanka Pharma')
  assert.equal(normalizeSupplierName('  Lanka Pharma  '), 'Lanka Pharma')
  assert.equal(normalizeSupplierName(null), null)
  assert.equal(normalizeSupplierName(undefined), null)
  assert.equal(normalizeSupplierName(''), null)
  assert.equal(normalizeSupplierName('   '), null)
})

test('normalizeSupplierName rejects non-string, non-nullish values', () => {
  assert.throws(
    () => normalizeSupplierName(123, 'prod-9'),
    /prod-9.*supplier_name/,
  )
  assert.throws(() => normalizeSupplierName({}, 'prod-9'), /supplier_name/)
  assert.throws(() => normalizeSupplierName(true, 'prod-9'), /supplier_name/)
})

test('deriveStockStatus classifies out_of_stock, low_stock, and adequate stock accurately', () => {
  assert.equal(deriveStockStatus(-3, 10), 'out_of_stock')
  assert.equal(deriveStockStatus(0, 10), 'out_of_stock')
  assert.equal(deriveStockStatus(0, 0), 'out_of_stock')
  assert.equal(deriveStockStatus(1, 10), 'low_stock')
  assert.equal(deriveStockStatus(10, 10), 'low_stock')
  assert.equal(deriveStockStatus(11, 10), null)
  assert.equal(deriveStockStatus(1, 0), null)
})

test('deriveStockStatus rejects invalid numeric values', () => {
  assert.throws(() => deriveStockStatus(Number.NaN, 10), /current_stock/)
  assert.throws(
    () => deriveStockStatus(Number.POSITIVE_INFINITY, 10),
    /current_stock/,
  )
  assert.throws(() => deriveStockStatus(2.5, 10), /current_stock/)
  assert.throws(() => deriveStockStatus(5, -1), /reorder_level/)
  assert.throws(() => deriveStockStatus(5, 1.5), /reorder_level/)
})

test('mapStockLevelToLowStockProduct maps low-stock and out-of-stock rows with suggestQuantity', () => {
  const low = mapStockLevelToLowStockProduct(
    makeRow({
      product_id: '  prod-low  ',
      name: '  Amoxicillin 500mg  ',
      unit: '  strip  ',
      supplier_name: '  Northern Medical  ',
      reorder_level: 15,
      current_stock: 6,
    }),
  )

  assert.deepEqual(low, {
    productId: 'prod-low',
    name: 'Amoxicillin 500mg',
    unit: 'strip',
    currentStock: 6,
    reorderLevel: 15,
    supplierName: 'Northern Medical',
    status: 'low_stock',
    suggestedQuantity: 24,
  })

  const out = mapStockLevelToLowStockProduct(
    makeRow({
      product_id: 'prod-out',
      current_stock: 0,
      reorder_level: 12,
      supplier_name: null,
    }),
  )

  assert.deepEqual(out, {
    productId: 'prod-out',
    name: 'Paracetamol 500mg',
    unit: 'strip',
    currentStock: 0,
    reorderLevel: 12,
    supplierName: null,
    status: 'out_of_stock',
    suggestedQuantity: 24,
  })
})

test('mapStockLevelToLowStockProduct handles blank suppliers, inactive products, and adequate stock', () => {
  const blankSupplier = mapStockLevelToLowStockProduct(
    makeRow({ supplier_name: '   ', current_stock: 2, reorder_level: 5 }),
  )
  assert.equal(blankSupplier?.supplierName, null)

  assert.equal(
    mapStockLevelToLowStockProduct(
      makeRow({ is_active: false, current_stock: 0 }),
    ),
    null,
  )
  assert.equal(
    mapStockLevelToLowStockProduct(
      makeRow({ is_active: true, current_stock: 11, reorder_level: 10 }),
    ),
    null,
  )
})

test('mapStockLevelToLowStockProduct supports numeric string current_stock and negative stock', () => {
  const fromString = mapStockLevelToLowStockProduct(
    makeRow({ current_stock: ' 5 ', reorder_level: 10 }),
  )
  assert.equal(fromString?.currentStock, 5)
  assert.equal(fromString?.status, 'low_stock')
  assert.equal(fromString?.suggestedQuantity, 15)

  const fromNegativeNumber = mapStockLevelToLowStockProduct(
    makeRow({ current_stock: -2, reorder_level: 10 }),
  )
  assert.equal(fromNegativeNumber?.currentStock, -2)
  assert.equal(fromNegativeNumber?.status, 'out_of_stock')
  assert.equal(fromNegativeNumber?.suggestedQuantity, 22)

  const fromNegativeString = mapStockLevelToLowStockProduct(
    makeRow({ current_stock: '-4', reorder_level: 0 }),
  )
  assert.equal(fromNegativeString?.currentStock, -4)
  assert.equal(fromNegativeString?.status, 'out_of_stock')
  assert.equal(fromNegativeString?.suggestedQuantity, 4)
})

test('mapStockLevelToLowStockProduct throws on invalid rows', () => {
  assert.throws(
    () => mapStockLevelToLowStockProduct(null as unknown as StockLevelRow),
    /expected an object/,
  )
  assert.throws(
    () => mapStockLevelToLowStockProduct(makeRow({ product_id: '   ' })),
    /product_id/,
  )
  assert.throws(
    () => mapStockLevelToLowStockProduct(makeRow({ name: '' })),
    /name/,
  )
  assert.throws(
    () => mapStockLevelToLowStockProduct(makeRow({ category: '' })),
    /category/,
  )
  assert.throws(
    () => mapStockLevelToLowStockProduct(makeRow({ unit: ' ' })),
    /unit/,
  )
  assert.throws(
    () =>
      mapStockLevelToLowStockProduct(
        makeRow({ is_active: 'true' as unknown as boolean }),
      ),
    /is_active/,
  )
  assert.throws(
    () => mapStockLevelToLowStockProduct(makeRow({ reorder_level: -1 })),
    /reorder_level/,
  )
  assert.throws(
    () => mapStockLevelToLowStockProduct(makeRow({ reorder_level: 2.5 })),
    /reorder_level/,
  )
  assert.throws(
    () =>
      mapStockLevelToLowStockProduct(
        makeRow({ reorder_level: '10' as unknown as number }),
      ),
    /reorder_level/,
  )
  assert.throws(
    () => mapStockLevelToLowStockProduct(makeRow({ current_stock: '12.5' })),
    /current_stock/,
  )
  assert.throws(
    () => mapStockLevelToLowStockProduct(makeRow({ current_stock: '12abc' })),
    /current_stock/,
  )
  assert.throws(
    () => mapStockLevelToLowStockProduct(makeRow({ current_stock: '' })),
    /current_stock/,
  )
  assert.throws(
    () =>
      mapStockLevelToLowStockProduct(
        makeRow({ current_stock: Number.MAX_SAFE_INTEGER + 1 }),
      ),
    /safe integer/,
  )
  assert.throws(
    () =>
      mapStockLevelToLowStockProduct(
        makeRow({ supplier_name: 42 as unknown as string }),
      ),
    /supplier_name/,
  )
})

test('mapStockLevelsToLowStockProducts filters inactive/healthy rows and sorts out_of_stock first then by name', () => {
  const rows: StockLevelRow[] = [
    makeRow({
      product_id: 'p-low-z',
      name: 'Zinc Tablets',
      current_stock: 3,
      reorder_level: 10,
    }),
    makeRow({
      product_id: 'p-ok',
      name: 'Adequate Item',
      current_stock: 50,
      reorder_level: 10,
    }),
    makeRow({
      product_id: 'p-inactive',
      name: 'Archived Item',
      is_active: false,
      current_stock: 0,
      reorder_level: 10,
    }),
    makeRow({
      product_id: 'p-out-b',
      name: 'Bandages',
      current_stock: 0,
      reorder_level: 5,
      supplier_name: null,
    }),
    makeRow({
      product_id: 'p-low-a',
      name: 'Amoxicillin',
      current_stock: '2',
      reorder_level: 8,
    }),
    makeRow({
      product_id: 'p-out-a',
      name: 'Aspirin',
      current_stock: -1,
      reorder_level: 10,
    }),
  ]

  const result = mapStockLevelsToLowStockProducts(rows)

  assert.deepEqual(
    result.map((item) => ({
      productId: item.productId,
      status: item.status,
      name: item.name,
    })),
    [
      { productId: 'p-out-a', status: 'out_of_stock', name: 'Aspirin' },
      { productId: 'p-out-b', status: 'out_of_stock', name: 'Bandages' },
      { productId: 'p-low-a', status: 'low_stock', name: 'Amoxicillin' },
      { productId: 'p-low-z', status: 'low_stock', name: 'Zinc Tablets' },
    ],
  )
})

test('mapStockLevelsToLowStockProducts rejects non-array input', () => {
  assert.throws(
    () => mapStockLevelsToLowStockProducts(null as unknown as StockLevelRow[]),
    /expected an array/,
  )
})
