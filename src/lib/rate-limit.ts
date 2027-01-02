import { isIP } from 'node:net'

export type RateLimitOptions = {
  /** Maximum number of failed attempts allowed inside the window. */
  limit: number
  /** Window length in milliseconds. */
  windowMs: number
  /**
   * Hard ceiling on tracked keys, so a flood of distinct keys cannot grow the
   * map without limit. Oldest keys are evicted first.
   */
  maxKeys?: number
}

export type RateLimitDecision =
  | { allowed: true; remaining: number }
  | { allowed: false; retryAfterSeconds: number }

type Bucket = { count: number; resetAt: number }

const DEFAULT_MAX_KEYS = 5_000

/**
 * Fixed-window limiter that counts failures rather than attempts.
 *
 * `check()` is read-only and `recordFailure()` is the only thing that spends
 * budget, so a person who keeps signing in successfully never locks
 * themselves out. Keys are capped at `maxKeys`.
 *
 * It lives in process memory, so it protects a single server instance. A
 * multi-instance deployment still leans on Supabase's own sign-in rate limit;
 * see docs/security-notes.md.
 */
export class RateLimiter {
  private readonly buckets = new Map<string, Bucket>()
  private readonly limit: number
  private readonly windowMs: number
  private readonly maxKeys: number
  private readonly now: () => number

  constructor(options: RateLimitOptions, now: () => number = () => Date.now()) {
    if (options.limit < 1) {
      throw new Error('RateLimiter: limit must be at least 1')
    }
    if (options.windowMs < 1) {
      throw new Error('RateLimiter: windowMs must be at least 1')
    }

    this.limit = options.limit
    this.windowMs = options.windowMs
    this.maxKeys = Math.max(1, options.maxKeys ?? DEFAULT_MAX_KEYS)
    this.now = now
  }

  /**
   * Reports whether this key may try again. Does not count anything, so
   * repeated checks cannot exhaust a budget on their own.
   */
  check(key: string): RateLimitDecision {
    const currentTime = this.now()
    const bucket = this.buckets.get(key)

    if (!bucket || bucket.resetAt <= currentTime) {
      return { allowed: true, remaining: this.limit }
    }

    if (bucket.count >= this.limit) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(
          1,
          Math.ceil((bucket.resetAt - currentTime) / 1000),
        ),
      }
    }

    return { allowed: true, remaining: this.limit - bucket.count }
  }

  /** Counts one attempt against a key. */
  recordAttempt(key: string): void {
    const currentTime = this.now()
    const bucket = this.buckets.get(key)

    if (!bucket || bucket.resetAt <= currentTime) {
      this.makeRoom(currentTime)
      this.buckets.set(key, {
        count: 1,
        resetAt: currentTime + this.windowMs,
      })
      return
    }

    bucket.count += 1
  }

  /** Counts one failed attempt against a key. Do not call on success. */
  recordFailure(key: string): void {
    this.recordAttempt(key)
  }

  reset(key?: string): void {
    if (key === undefined) this.buckets.clear()
    else this.buckets.delete(key)
  }

  get size(): number {
    return this.buckets.size
  }

  /** Drops expired entries, then the oldest keys, until there is room. */
  private makeRoom(currentTime: number): void {
    if (this.buckets.size < this.maxKeys) return

    for (const [key, bucket] of this.buckets) {
      if (bucket.resetAt <= currentTime) this.buckets.delete(key)
    }

    while (this.buckets.size >= this.maxKeys) {
      // A Map iterates in insertion order, and every entry created here has
      // the same window length, so the first key is also the first to expire.
      const oldest: string | undefined = this.buckets.keys().next().value
      if (oldest === undefined) return
      this.buckets.delete(oldest)
    }
  }
}

/**
 * Five failed sign-ins per email address in five minutes.
 *
 * Keyed on the email alone. It deliberately does not include the client
 * address: combining the two would let an attacker reset the per-account
 * budget by rotating a forwarding header.
 */
export const LOGIN_ATTEMPT_LIMIT: RateLimitOptions = {
  limit: 5,
  windowMs: 5 * 60_000,
}

/** Twenty failed sign-ins per client address in five minutes, to slow spraying. */
export const LOGIN_CLIENT_LIMIT: RateLimitOptions = {
  limit: 20,
  windowMs: 5 * 60_000,
}

export const loginAttemptLimiter = new RateLimiter(LOGIN_ATTEMPT_LIMIT)
export const loginClientLimiter = new RateLimiter(LOGIN_CLIENT_LIMIT)

export type LoginLimitDecision =
  | { allowed: true }
  | { allowed: false; retryAfterSeconds: number }

/**
 * Applies both login limits to one attempt.
 *
 * The per-email limit is enforced on every request. The per-client limit runs
 * only when the platform supplied a trusted client address; see
 * clientAddressFromHeaders() for why the two are never folded into one key.
 */
export function checkLoginLimits(
  email: string,
  clientAddress: string | null,
): LoginLimitDecision {
  const attempt = loginAttemptLimiter.check(email)
  if (!attempt.allowed) return attempt

  if (clientAddress) {
    const client = loginClientLimiter.check(clientAddress)
    if (!client.allowed) return client
  }

  return { allowed: true }
}

/** Records one failed sign-in. Only a failure spends budget. */
export function recordLoginFailure(
  email: string,
  clientAddress: string | null,
): void {
  loginAttemptLimiter.recordFailure(email)
  if (clientAddress) loginClientLimiter.recordFailure(clientAddress)
}

/** Clears both budgets after a successful sign-in. */
export function resetLoginLimits(
  email: string,
  clientAddress: string | null,
): void {
  loginAttemptLimiter.reset(email)
  if (clientAddress) loginClientLimiter.reset(clientAddress)
}

/**
 * Headers that Vercel sets itself for the client address, in the order they
 * are read.
 *
 * Vercel documents `x-vercel-forwarded-for`, `x-real-ip` and `x-forwarded-for`
 * as the client's public IP address, and states that it overwrites
 * `x-forwarded-for` to prevent IP spoofing. `x-vercel-forwarded-for` is tried
 * first because it keeps Vercel's own value even if a proxy is placed on top
 * of Vercel. See docs/deployment.md.
 *
 * This list is only trustworthy while the site runs on Vercel. A client can
 * set any of these headers on a host that does not overwrite them, which is
 * why the value is also checked to be one valid IP address. If the site moves
 * to another host, point this function at that host's own header.
 */
const VERCEL_CLIENT_ADDRESS_HEADERS = [
  'x-vercel-forwarded-for',
  'x-real-ip',
  'x-forwarded-for',
] as const

/**
 * Trusted client address for the per-client limit, or null when the platform
 * does not supply one.
 *
 * Only a single, valid IPv4 or IPv6 address is accepted. A comma-separated
 * list, an empty value or any other text is rejected and returns null: Vercel
 * sets one address, so anything else did not come from the Vercel edge. When
 * the first Vercel header is present but invalid, the function returns null
 * instead of falling through to another header.
 *
 * A missing or invalid address returns null and the caller skips the
 * per-client limit; the per-email limit is still enforced. It is not replaced
 * with one shared key: the limit is checked before the password is verified,
 * so a shared bucket would let a single attacker refuse every sign-in on the
 * site. On Vercel the header is set on every request, so the skip is a
 * degraded-mode safeguard, not the normal path.
 */
export function clientAddressFromHeaders(headers: Headers): string | null {
  for (const name of VERCEL_CLIENT_ADDRESS_HEADERS) {
    const value = headers.get(name)?.trim()
    if (!value) continue
    if (value.includes(',')) return null
    return isIP(value) === 0 ? null : value
  }
  return null
}

/** Ten booking attempts per trusted IP in ten minutes. */
export const BOOKING_ATTEMPT_LIMIT: RateLimitOptions = {
  limit: 10,
  windowMs: 10 * 60_000,
}

export const bookingAttemptLimiter = new RateLimiter(BOOKING_ATTEMPT_LIMIT)

export type BookingLimitDecision =
  | { allowed: true }
  | { allowed: false; retryAfterSeconds: number }

/** Checks the booking limit for one trusted client address. */
export function checkBookingLimit(
  clientAddress: string | null,
): BookingLimitDecision {
  if (!clientAddress) return { allowed: true }

  const decision = bookingAttemptLimiter.check(clientAddress)
  if (!decision.allowed) return decision

  return { allowed: true }
}

/** Records one booking attempt for a trusted client address. */
export function recordBookingAttempt(clientAddress: string | null): void {
  if (clientAddress) {
    bookingAttemptLimiter.recordAttempt(clientAddress)
  }
}
