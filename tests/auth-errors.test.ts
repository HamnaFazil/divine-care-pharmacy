import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  INVALID_CREDENTIALS_MESSAGE,
  RATE_LIMIT_MESSAGE,
  SERVICE_UNAVAILABLE_MESSAGE,
  kindForAuthError,
  localRateLimitMessage,
  messageForAuthError,
} from '../src/lib/auth-errors.ts'

test('wrong passwords and missing users look identical', () => {
  assert.equal(messageForAuthError(null), INVALID_CREDENTIALS_MESSAGE)
  assert.equal(
    messageForAuthError({ message: 'Invalid login credentials' }),
    INVALID_CREDENTIALS_MESSAGE,
  )
  assert.equal(
    messageForAuthError({ message: 'User not found' }),
    INVALID_CREDENTIALS_MESSAGE,
  )
})

test('rate limits are recognised by status, code or message', () => {
  assert.equal(messageForAuthError({ status: 429 }), RATE_LIMIT_MESSAGE)
  assert.equal(
    messageForAuthError({ code: 'over_request_rate_limit' }),
    RATE_LIMIT_MESSAGE,
  )
  assert.equal(
    messageForAuthError({ message: 'Too many requests' }),
    RATE_LIMIT_MESSAGE,
  )
})

test('failures are classified for the form instead of matching message text', () => {
  assert.equal(kindForAuthError(null), 'invalid')
  assert.equal(
    kindForAuthError({ message: 'Invalid login credentials' }),
    'invalid',
  )
  assert.equal(kindForAuthError({ status: 429 }), 'rate')
  assert.equal(
    kindForAuthError({ code: 'over_email_send_rate_limit' }),
    'rate',
  )
})

test('the retryable message reveals nothing about an account', () => {
  assert.ok(SERVICE_UNAVAILABLE_MESSAGE.length > 0)

  const lower = SERVICE_UNAVAILABLE_MESSAGE.toLowerCase()
  for (const word of ['email', 'password', 'account', 'inactive', 'not found']) {
    assert.equal(
      lower.includes(word),
      false,
      `message must not mention "${word}"`,
    )
  }
})

test('the local limiter explains how long to wait', () => {
  assert.equal(
    localRateLimitMessage(30),
    'Too many attempts. Please try again in 1 minute.',
  )
  assert.equal(
    localRateLimitMessage(120),
    'Too many attempts. Please try again in 2 minutes.',
  )
})
