import assert from 'node:assert/strict'
import { test } from 'node:test'

import { loginSchema, nameSchema, phoneSchema } from '../src/lib/validation.ts'

test('the login schema trims and lowercases the email', () => {
  const result = loginSchema.safeParse({
    email: '  Staff@Example.COM ',
    password: 'correct horse',
  })

  assert.equal(result.success, true)
  if (result.success) {
    assert.equal(result.data.email, 'staff@example.com')
  }
})

test('the login schema rejects a malformed email', () => {
  const result = loginSchema.safeParse({
    email: 'not-an-email',
    password: 'secret',
  })

  assert.equal(result.success, false)
  if (!result.success) {
    assert.equal(result.error.issues[0]?.message, 'Enter a valid email')
  }
})

test('the login schema requires a password', () => {
  assert.equal(
    loginSchema.safeParse({ email: 'a@b.co', password: '' }).success,
    false,
  )
})

test('phone numbers are normalised and validated', () => {
  assert.equal(phoneSchema.safeParse('077 325 4201').success, true)
  assert.equal(phoneSchema.safeParse('+94773254201').success, true)
  assert.equal(phoneSchema.safeParse('12345').success, false)
})

test('names need at least two characters', () => {
  assert.equal(nameSchema.safeParse('A').success, false)
  assert.equal(nameSchema.safeParse('Amal').success, true)
})

test('over-long fields are rejected before any network call', () => {
  const longEmail = `${'a'.repeat(250)}@example.com`
  const emailResult = loginSchema.safeParse({
    email: longEmail,
    password: 'secret',
  })
  assert.equal(emailResult.success, false)
  if (!emailResult.success) {
    assert.equal(emailResult.error.issues[0]?.message, 'Enter a valid email')
  }

  const longPassword = loginSchema.safeParse({
    email: 'a@b.co',
    password: 'p'.repeat(201),
  })
  assert.equal(longPassword.success, false)
  if (!longPassword.success) {
    assert.equal(longPassword.error.issues[0]?.message, 'Password is too long')
  }

  assert.equal(
    loginSchema.safeParse({ email: 'a@b.co', password: 'p'.repeat(200) })
      .success,
    true,
  )
  assert.equal(nameSchema.safeParse('n'.repeat(81)).success, false)
})
