/** Messages shown on the login screen. Kept separate so they can be unit tested. */

export const INVALID_CREDENTIALS_MESSAGE = 'Invalid email or password'

export const RATE_LIMIT_MESSAGE =
  'Too many attempts. Please wait a few minutes and try again.'

export const INACTIVE_ACCOUNT_MESSAGE =
  'This account is inactive. Please contact the owner.'

/**
 * Shown when the password was correct but the profile lookup failed for a
 * reason that is not "no profile" — a database, network or RLS problem.
 *
 * It is deliberately neutral: the person is already authenticated at this
 * point, so nothing here can reveal whether an account exists.
 */
export const SERVICE_UNAVAILABLE_MESSAGE =
  'Something went wrong while signing you in. Please try again.'

/**
 * Shown by the login screen when the visitor already has a session but their
 * profile could not be read — a database, network or RLS problem.
 *
 * It stays neutral (it never says whether an account exists) and names the only
 * action available: retry. Because it is not a redirect, it cannot start a
 * loop.
 */
export const SESSION_CHECK_UNAVAILABLE_MESSAGE =
  'We could not check your staff access right now. Please refresh the page to try again.'

export type AuthErrorLike = {
  message?: string
  status?: number
  code?: string
}

/**
 * How the login screen should present a failure. The form uses this instead of
 * matching on message text, so rewording a message cannot change its styling.
 */
export type AuthFailureKind = 'invalid' | 'rate' | 'inactive' | 'unavailable'

function isRateLimitError(error: AuthErrorLike | null | undefined): boolean {
  if (!error) return false

  const message = (error.message ?? '').toLowerCase()
  return (
    error.status === 429 ||
    error.code === 'over_request_rate_limit' ||
    error.code === 'over_email_send_rate_limit' ||
    message.includes('too many') ||
    message.includes('rate limit')
  )
}

/**
 * Maps a Supabase auth error onto a user-facing message.
 *
 * A wrong email and a wrong password must look identical, so everything that is
 * not an explicit rate limit falls back to the same generic sentence.
 */
export function messageForAuthError(error: AuthErrorLike | null | undefined): string {
  return isRateLimitError(error) ? RATE_LIMIT_MESSAGE : INVALID_CREDENTIALS_MESSAGE
}

export function kindForAuthError(
  error: AuthErrorLike | null | undefined,
): Extract<AuthFailureKind, 'invalid' | 'rate'> {
  return isRateLimitError(error) ? 'rate' : 'invalid'
}

export function localRateLimitMessage(retryAfterSeconds: number): string {
  const minutes = Math.max(1, Math.ceil(retryAfterSeconds / 60))
  return `Too many attempts. Please try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`
}
