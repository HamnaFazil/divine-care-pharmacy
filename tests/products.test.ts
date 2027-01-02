import { test } from 'node:test'
import assert from 'node:assert/strict'
import { productSchema } from '../src/lib/products.ts'

const validProduct = {
  name: 'Test Tablet',
  genericName: 'Test Generic',
  category: 'Medicines',
  brand: 'Test Brand',
  unit: 'tablet',
  sellingPrice: 100,
  costPrice: 70,
  reorderLevel: 10,
  supplierName: 'Test Supplier',
}

test('accepts a valid product', () => {
  assert.equal(productSchema.safeParse(validProduct).success, true)
})

test('rejects a blank product name', () => {
  assert.equal(
    productSchema.safeParse({ ...validProduct, name: ' ' }).success,
    false,
  )
})

test('rejects negative prices', () => {
  assert.equal(
    productSchema.safeParse({ ...validProduct, sellingPrice: -10 }).success,
    false,
  )
  assert.equal(
    productSchema.safeParse({ ...validProduct, costPrice: -10 }).success,
    false,
  )
})

test('rejects empty numeric fields', () => {
  for (const field of ['sellingPrice', 'costPrice', 'reorderLevel']) {
    assert.equal(
      productSchema.safeParse({ ...validProduct, [field]: '' }).success,
      false,
    )
  }
})

test('rejects fractional and negative reorder levels', () => {
  for (const reorderLevel of [1.5, -1]) {
    assert.equal(
      productSchema.safeParse({ ...validProduct, reorderLevel }).success,
      false,
    )
  }
})

test('accepts zero prices and reorder level', () => {
  assert.equal(
    productSchema.safeParse({
      ...validProduct,
      sellingPrice: 0,
      costPrice: 0,
      reorderLevel: 0,
    }).success,
    true,
  )
})

test('rejects an unknown unit', () => {
  assert.equal(
    productSchema.safeParse({ ...validProduct, unit: 'kg' }).success,
    false,
  )
})