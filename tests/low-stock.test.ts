import assert from 'node:assert/strict'
import { test } from 'node:test'

import type { StockRow } from '../src/lib/stock.ts'
import { getStockStatus } from '../src/lib/stock-status.ts'
import {
  deriveStockStatus,
  mapStockLevelToLowStockProduct,
  mapStockLevelsToLowStockProducts,
  normalizeSupplierName,
} from '../src/lib/low-stock.ts'

function makeRow(overrides: Partial<StockRow> = {}): StockRow {
  const row: StockRow = {
    productId: 'prod-1',
    name: 'Paracetamol 500mg',
    category: 'Medicines',
    unit: 'strip',
    reorderLevel: 10,
    supplierName: 'Lanka Pharma',
    currentStock: 4,
    status: 'low_stock',
    ...overrides,
  }

  return {
    ...row,
    status: getStockStatus(row.currentStock, row.reorderLevel),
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

test('mapStockLevelToLowStockProduct maps low-stock and out-of-stock rows with suggested quantities', () => {
  const low = mapStockLevelToLowStockProduct(
    makeRow({
      productId: '  prod-low  ',
      name: '  Amoxicillin 500mg  ',
      unit: '  strip  ',
      supplierName: '  Northern Medical  ',
      reorderLevel: 15,
      currentStock: 6,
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
      productId: 'prod-out',
      currentStock: 0,
      reorderLevel: 12,
      supplierName: null,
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

test('mapStockLevelToLowStockProduct handles blank suppliers and adequate stock', () => {
  const blankSupplier = mapStockLevelToLowStockProduct(
    makeRow({ supplierName: '   ', currentStock: 2, reorderLevel: 5 }),
  )
  assert.equal(blankSupplier?.supplierName, null)

  assert.equal(
    mapStockLevelToLowStockProduct(
      makeRow({ currentStock: 11, reorderLevel: 10 }),
    ),
    null,
  )
})

test('mapStockLevelToLowStockProduct preserves negative stock as out of stock', () => {
  const product = mapStockLevelToLowStockProduct(
    makeRow({ currentStock: -2, reorderLevel: 10 }),
  )
  assert.equal(product?.currentStock, -2)
  assert.equal(product?.status, 'out_of_stock')
  assert.equal(product?.suggestedQuantity, 22)
})

test('mapStockLevelToLowStockProduct rejects invalid numeric values before filtering in-stock rows', () => {
  assert.throws(
    () => mapStockLevelToLowStockProduct(makeRow({ currentStock: Number.NaN })),
    /current_stock/,
  )
  assert.throws(
    () =>
      mapStockLevelToLowStockProduct(
        makeRow({ currentStock: Number.MAX_SAFE_INTEGER + 1 }),
      ),
    /safe integer/,
  )
  assert.throws(
    () => mapStockLevelToLowStockProduct(makeRow({ reorderLevel: -1 })),
    /reorder_level/,
  )
  assert.throws(
    () => mapStockLevelToLowStockProduct(makeRow({ reorderLevel: 2.5 })),
    /reorder_level/,
  )
})

test('mapStockLevelToLowStockProduct throws on invalid rows', () => {
  assert.throws(
    () => mapStockLevelToLowStockProduct(null as unknown as StockRow),
    /expected an object/,
  )
  assert.throws(
    () => mapStockLevelToLowStockProduct(makeRow({ productId: '   ' })),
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
        makeRow({ reorderLevel: '10' as unknown as number }),
      ),
    /reorder_level/,
  )
  assert.throws(
    () =>
      mapStockLevelToLowStockProduct(
        makeRow({ supplierName: 42 as unknown as string }),
      ),
    /supplier_name/,
  )
})

test('mapStockLevelsToLowStockProducts filters healthy rows and sorts out_of_stock first then by name', () => {
  const rows: StockRow[] = [
    makeRow({
      productId: 'p-low-z',
      name: 'Zinc Tablets',
      currentStock: 3,
      reorderLevel: 10,
    }),
    makeRow({
      productId: 'p-ok',
      name: 'Adequate Item',
      currentStock: 50,
      reorderLevel: 10,
    }),
    makeRow({
      productId: 'p-out-b',
      name: 'Bandages',
      currentStock: 0,
      reorderLevel: 5,
      supplierName: null,
    }),
    makeRow({
      productId: 'p-low-a',
      name: 'Amoxicillin',
      currentStock: 2,
      reorderLevel: 8,
    }),
    makeRow({
      productId: 'p-out-a',
      name: 'Aspirin',
      currentStock: -1,
      reorderLevel: 10,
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
    () => mapStockLevelsToLowStockProducts(null as unknown as StockRow[]),
    /expected an array/,
  )
})
