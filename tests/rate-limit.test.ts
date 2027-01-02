import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  BOOKING_ATTEMPT_LIMIT,
  bookingAttemptLimiter,
  LOGIN_CLIENT_LIMIT,
  RateLimiter,
  checkBookingLimit,
  checkLoginLimits,
  clientAddressFromHeaders,
  loginAttemptLimiter,
  loginClientLimiter,
  recordBookingAttempt,
  recordLoginFailure,
} from '../src/lib/rate-limit.ts'

function limiterWith(
  options: { limit: number; windowMs: number; maxKeys?: number },
  clock: { now: number },
) {
  return new RateLimiter(options, () => clock.now)
}

test('allows attempts up to the limit, then refuses', () => {
  const clock = { now: 1_000 }
  const limiter = limiterWith({ limit: 3, windowMs: 60_000 }, clock)

  assert.deepEqual(limiter.check('staff@example.com'), {
    allowed: true,
    remaining: 3,
  })

  limiter.recordFailure('staff@example.com')
  assert.deepEqual(limiter.check('staff@example.com'), {
    allowed: true,
    remaining: 2,
  })

  limiter.recordFailure('staff@example.com')
  limiter.recordFailure('staff@example.com')

  const blocked = limiter.check('staff@example.com')
  assert.equal(blocked.allowed, false)
  if (!blocked.allowed) {
    assert.ok(blocked.retryAfterSeconds >= 1)
    assert.ok(blocked.retryAfterSeconds <= 60)
  }
})

test('a successful sign-in does not spend the budget', () => {
  const clock = { now: 0 }
  const limiter = limiterWith({ limit: 5, windowMs: 60_000 }, clock)

  // Fifty checks and no failures: still fully available.
  for (let attempt = 0; attempt < 50; attempt += 1) {
    assert.equal(limiter.check('staff@example.com').allowed, true)
  }
  assert.equal(limiter.size, 0, 'check() must not create a bucket')

  limiter.recordFailure('staff@example.com')
  assert.deepEqual(limiter.check('staff@example.com'), {
    allowed: true,
    remaining: 4,
  })
})

test('tracks each key independently', () => {
  const clock = { now: 0 }
  const limiter = limiterWith({ limit: 1, windowMs: 60_000 }, clock)

  limiter.recordFailure('a@example.com')
  assert.equal(limiter.check('a@example.com').allowed, false)
  assert.equal(limiter.check('b@example.com').allowed, true)
})

test('the window resets once it expires', () => {
  const clock = { now: 0 }
  const limiter = limiterWith({ limit: 1, windowMs: 1_000 }, clock)

  limiter.recordFailure('a')
  assert.equal(limiter.check('a').allowed, false)
  clock.now = 999
  assert.equal(limiter.check('a').allowed, false)
  clock.now = 1_000
  assert.equal(limiter.check('a').allowed, true)
})

test('reset clears a key or the whole store', () => {
  const clock = { now: 0 }
  const limiter = limiterWith({ limit: 1, windowMs: 60_000 }, clock)

  limiter.recordFailure('a')
  limiter.reset('a')
  assert.equal(limiter.check('a').allowed, true)

  limiter.recordFailure('b')
  limiter.reset()
  assert.equal(limiter.size, 0)
})

test('key growth is bounded by maxKeys', () => {
  const clock = { now: 0 }
  const limiter = limiterWith(
    { limit: 5, windowMs: 60_000, maxKeys: 3 },
    clock,
  )

  for (let index = 0; index < 20; index += 1) {
    limiter.recordFailure(`attacker-${index}`)
  }

  assert.ok(limiter.size <= 3, `expected at most 3 keys, saw ${limiter.size}`)
  // The most recent key is still tracked, oldest ones were evicted.
  assert.equal(limiter.check('attacker-19').allowed, true)
})

test('expired keys are dropped before live keys are evicted', () => {
  const clock = { now: 0 }
  const limiter = limiterWith(
    { limit: 5, windowMs: 1_000, maxKeys: 2 },
    clock,
  )

  limiter.recordFailure('old-1')
  limiter.recordFailure('old-2')

  clock.now = 2_000
  limiter.recordFailure('fresh')

  assert.equal(limiter.size, 1)
  assert.deepEqual(limiter.check('fresh'), { allowed: true, remaining: 4 })
})

test('the Vercel client address headers are read', () => {
  assert.equal(
    clientAddressFromHeaders(
      new Headers({ 'x-vercel-forwarded-for': '203.0.113.7' }),
    ),
    '203.0.113.7',
  )
  assert.equal(
    clientAddressFromHeaders(new Headers({ 'x-real-ip': '203.0.113.9' })),
    '203.0.113.9',
  )
  assert.equal(
    clientAddressFromHeaders(new Headers({ 'x-forwarded-for': ' 2001:db8::1 ' })),
    '2001:db8::1',
  )
})

test('Vercel headers are read in order of trust', () => {
  const all = new Headers({
    'x-vercel-forwarded-for': '203.0.113.7',
    'x-real-ip': '203.0.113.8',
    'x-forwarded-for': '203.0.113.9',
  })
  assert.equal(clientAddressFromHeaders(all), '203.0.113.7')

  const noVercel = new Headers({
    'x-real-ip': '203.0.113.8',
    'x-forwarded-for': '203.0.113.9',
  })
  assert.equal(clientAddressFromHeaders(noVercel), '203.0.113.8')
})

test('a missing address returns null', () => {
  assert.equal(clientAddressFromHeaders(new Headers()), null)
  assert.equal(
    clientAddressFromHeaders(new Headers({ 'x-real-ip': '   ' })),
    null,
  )
  assert.equal(
    clientAddressFromHeaders(new Headers({ 'x-nf-client-connection-ip': '203.0.113.7' })),
    null,
  )
})

test('an invalid address is rejected rather than trusted', () => {
  for (const value of [
    'not-an-ip',
    '999.1.1.1',
    '203.0.113.7, 198.51.100.1',
    '203.0.113.7:1234',
    'unknown',
    '203.0.113.7 extra',
  ]) {
    assert.equal(
      clientAddressFromHeaders(new Headers({ 'x-vercel-forwarded-for': value })),
      null,
      `expected ${JSON.stringify(value)} to be rejected`,
    )
  }

  // An invalid higher-priority header must not fall through to another one.
  const mixed = new Headers({
    'x-vercel-forwarded-for': 'not-an-ip',
    'x-forwarded-for': '203.0.113.9',
  })
  assert.equal(clientAddressFromHeaders(mixed), null)
})

test('a spoofed forwarding header cannot bypass the per-email limit', () => {
  resetSharedLimiters()
  const email = 'staff@example.com'
  const allowed: boolean[] = []

  for (let attempt = 0; attempt < 6; attempt += 1) {
    // Each request claims a different forwarding address, as an attacker would.
    // A non-IP claim is rejected, and a valid one still never touches the
    // per-email bucket, which is keyed on the email alone.
    const spoofed = new Headers({
      'x-forwarded-for': `198.51.100.${attempt}`,
    })
    const nullHeaders = new Headers({ 'x-forwarded-for': 'spoofed' })
    assert.equal(clientAddressFromHeaders(nullHeaders), null)

    const address = clientAddressFromHeaders(spoofed)
    const decision = checkLoginLimits(email, address)
    allowed.push(decision.allowed)
    if (decision.allowed) recordLoginFailure(email, address)
  }

  assert.deepEqual(allowed, [true, true, true, true, true, false])
  resetSharedLimiters()
})

test('the email limit and the client limit stay independent', () => {
  const clock = { now: 0 }
  const perEmail = limiterWith({ limit: 5, windowMs: 60_000 }, clock)
  const perClient = limiterWith({ limit: 20, windowMs: 60_000 }, clock)

  for (let attempt = 0; attempt < 5; attempt += 1) {
    perEmail.recordFailure('staff@example.com')
    perClient.recordFailure('203.0.113.7')
  }

  // The email is spent; the client address has fifteen failures left.
  assert.equal(perEmail.check('staff@example.com').allowed, false)
  assert.deepEqual(perClient.check('203.0.113.7'), {
    allowed: true,
    remaining: 15,
  })
})

function resetSharedLimiters() {
  loginAttemptLimiter.reset()
  loginClientLimiter.reset()
}

test('without a trusted address the per-email limit still applies', () => {
  resetSharedLimiters()

  const outcomes: boolean[] = []
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const decision = checkLoginLimits('staff@example.com', null)
    outcomes.push(decision.allowed)
    if (decision.allowed) recordLoginFailure('staff@example.com', null)
  }

  assert.deepEqual(outcomes, [true, true, true, true, true, false])
  // No shared fallback bucket is created, so nobody else is throttled by these
  // attempts.
  assert.equal(loginClientLimiter.size, 0)
  assert.equal(checkLoginLimits('other@example.com', null).allowed, true)

  resetSharedLimiters()
})

test('an exhausted client bucket refuses a fresh email', () => {
  resetSharedLimiters()

  for (let attempt = 0; attempt < LOGIN_CLIENT_LIMIT.limit; attempt += 1) {
    recordLoginFailure(`spray-${attempt}@example.com`, '203.0.113.7')
  }

  const blocked = checkLoginLimits('staff@example.com', '203.0.113.7')
  assert.equal(blocked.allowed, false)
  if (!blocked.allowed) assert.ok(blocked.retryAfterSeconds >= 1)

  resetSharedLimiters()
})

test('booking rate limit allows the first ten attempts for one IP', () => {
  const clock = { now: 0 }
  const limiter = new RateLimiter(BOOKING_ATTEMPT_LIMIT, () => clock.now)
  const ip = '203.0.113.10'

  for (let attempt = 0; attempt < 10; attempt += 1) {
    assert.equal(limiter.check(ip).allowed, true, `attempt ${attempt + 1}`)
    limiter.recordAttempt(ip)
  }

  const blocked = limiter.check(ip)
  assert.equal(blocked.allowed, false)
  if (!blocked.allowed) {
    assert.ok(blocked.retryAfterSeconds >= 1)
  }
})

test('booking rate limit resets after ten minutes', () => {
  const clock = { now: 0 }
  const limiter = new RateLimiter(BOOKING_ATTEMPT_LIMIT, () => clock.now)
  const ip = '203.0.113.11'

  for (let attempt = 0; attempt < 10; attempt += 1) {
    limiter.recordAttempt(ip)
  }
  assert.equal(limiter.check(ip).allowed, false)

  clock.now = 10 * 60_000
  assert.equal(limiter.check(ip).allowed, true)
})

test('booking rate limits are independent per IP', () => {
  const clock = { now: 0 }
  const limiter = new RateLimiter(BOOKING_ATTEMPT_LIMIT, () => clock.now)

  for (let attempt = 0; attempt < 10; attempt += 1) {
    limiter.recordAttempt('203.0.113.20')
  }

  assert.equal(limiter.check('203.0.113.20').allowed, false)
  assert.equal(limiter.check('203.0.113.21').allowed, true)
})

test('booking rate limit skips a missing or invalid client address', () => {
  assert.deepEqual(checkBookingLimit(null), { allowed: true })
  assert.equal(clientAddressFromHeaders(new Headers()), null)
  assert.equal(clientAddressFromHeaders(new Headers([['x-forwarded-for', 'not-an-ip']])), null)

  const invalidHeaders = new Headers([['x-forwarded-for', '1.2.3.4, 5.6.7.8']])
  assert.equal(clientAddressFromHeaders(invalidHeaders), null)
  assert.deepEqual(checkBookingLimit(clientAddressFromHeaders(invalidHeaders)), {
    allowed: true,
  })
})

test('booking attempts are recorded for a trusted address', () => {
  bookingAttemptLimiter.reset()
  const ip = '203.0.113.30'

  for (let attempt = 0; attempt < 10; attempt += 1) {
    assert.equal(checkBookingLimit(ip).allowed, true)
    recordBookingAttempt(ip)
  }

  assert.equal(checkBookingLimit(ip).allowed, false)
})
