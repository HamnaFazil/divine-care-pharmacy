import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sameProductIdentity } from '../src/lib/products.ts'

test('matches names and brands without case sensitivity', () => {
  assert.equal(
    sameProductIdentity(
      { name: 'Test Tablet', brand: 'Brand A' },
      { name: 'test tablet', brand: 'brand a' },
    ),
    true,
  )
})

test('ignores surrounding spaces', () => {
  assert.equal(
    sameProductIdentity(
      { name: ' Test Tablet ', brand: ' Brand A ' },
      { name: 'Test Tablet', brand: 'Brand A' },
    ),
    true,
  )
})

test('treats empty and missing brands alike', () => {
  assert.equal(
    sameProductIdentity(
      { name: 'Test Tablet', brand: null },
      { name: 'Test Tablet', brand: '' },
    ),
    true,
  )
})

test('distinguishes different brands', () => {
  assert.equal(
    sameProductIdentity(
      { name: 'Test Tablet', brand: 'Brand A' },
      { name: 'Test Tablet', brand: 'Brand B' },
    ),
    false,
  )
})

test('distinguishes different names', () => {
  assert.equal(
    sameProductIdentity(
      { name: 'Test Tablet', brand: 'Brand A' },
      { name: 'Test Bottle', brand: 'Brand A' },
    ),
    false,
  )
})
test('treats an undefined brand like an empty brand', () => {
  assert.equal(
    sameProductIdentity(
      { name: 'Test Tablet', brand: undefined },
      { name: 'Test Tablet', brand: '' },
    ),
    true,
  )
})