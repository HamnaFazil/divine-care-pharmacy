import assert from 'node:assert/strict'
import { test } from 'node:test'

import { DEFAULT_STAFF_PATH, safeNextPath } from '../src/lib/route-guard.ts'

test('keeps paths inside the staff area', () => {
  assert.equal(safeNextPath('/staff'), '/staff')
  assert.equal(safeNextPath('/staff/appointments'), '/staff/appointments')
  assert.equal(safeNextPath('/staff?tab=1'), '/staff?tab=1')
  assert.equal(safeNextPath('/staff/appointments#top'), '/staff/appointments#top')
})

test('falls back when the value is missing or blank', () => {
  assert.equal(safeNextPath(undefined), DEFAULT_STAFF_PATH)
  assert.equal(safeNextPath(null), DEFAULT_STAFF_PATH)
  assert.equal(safeNextPath(''), DEFAULT_STAFF_PATH)
  assert.equal(safeNextPath('   '), DEFAULT_STAFF_PATH)
})

test('rejects off-site and protocol-relative targets', () => {
  assert.equal(safeNextPath('https://evil.example'), DEFAULT_STAFF_PATH)
  assert.equal(safeNextPath('//evil.example/staff'), DEFAULT_STAFF_PATH)
  assert.equal(safeNextPath('/\\evil.example'), DEFAULT_STAFF_PATH)
  assert.equal(safeNextPath('/staff\\..\\evil'), DEFAULT_STAFF_PATH)
})

test('rejects routes that merely start with the staff prefix', () => {
  assert.equal(safeNextPath('/staffish'), DEFAULT_STAFF_PATH)
  assert.equal(safeNextPath('/staff-area'), DEFAULT_STAFF_PATH)
  assert.equal(safeNextPath('/admin'), DEFAULT_STAFF_PATH)
})

test('rejects control characters', () => {
  assert.equal(safeNextPath('/staff\u0000'), DEFAULT_STAFF_PATH)
  assert.equal(safeNextPath('/staff\n'), DEFAULT_STAFF_PATH)
})
