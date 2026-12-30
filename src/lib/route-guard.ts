/**
 * Navigation rules shared by the session proxy and `requireUser()`.
 *
 * This module deliberately imports nothing: no Next.js, no Supabase, and no
 * relative modules. `next/server` cannot be resolved by the Node test runner,
 * and Node's ESM loader will not resolve an extensionless relative import, so
 * keeping the rules self-contained is what lets `npm test` exercise the real
 * decisions. `src/lib/supabase/middleware.ts` only builds responses.
 */

export const DEFAULT_STAFF_PATH = '/staff'
export const LOGIN_PATH = '/login'

/**
 * Returns a safe in-app destination for post-login navigation.
 *
 * Only paths inside `/staff` are accepted. Anything else — an absolute URL, a
 * protocol-relative path, a backslash trick or a sibling route such as
 * `/staffish` — falls back to `/staff`, so a crafted `next` value can never
 * send a signed-in person off-site.
 */
export function safeNextPath(value: string | null | undefined): string {
  if (!value) return DEFAULT_STAFF_PATH

  const candidate = value.trim()
  if (!candidate.startsWith(DEFAULT_STAFF_PATH)) return DEFAULT_STAFF_PATH
  if (candidate.startsWith('//')) return DEFAULT_STAFF_PATH
  if (candidate.includes('\\')) return DEFAULT_STAFF_PATH
  if (/[\u0000-\u001f\u007f]/.test(candidate)) return DEFAULT_STAFF_PATH

  const rest = candidate.slice(DEFAULT_STAFF_PATH.length)
  const isSegmentBoundary =
    rest === '' || rest.startsWith('/') || rest.startsWith('?') || rest.startsWith('#')
  if (!isSegmentBoundary) return DEFAULT_STAFF_PATH

  return candidate
}

/**
 * Login path carrying a validated return destination.
 *
 * Without a destination the plain login path is returned, so a caller never has
 * to build this URL or remember to encode it.
 */
export function loginPathWithNext(nextPath?: string | null): string {
  if (!nextPath) return LOGIN_PATH
  return `${LOGIN_PATH}?next=${encodeURIComponent(safeNextPath(nextPath))}`
}

/** Headers a rotated session response must keep when it becomes a redirect. */
export const SESSION_HEADERS_TO_PRESERVE = [
  'cache-control',
  'expires',
  'pragma',
] as const

/**
 * True for `/staff` and its children only.
 *
 * `/staffish`, `/staffing` and `/staff-directory` are different routes and must
 * not be guarded, or a future public page would start demanding a login.
 */
export function isStaffPath(pathname: string): boolean {
  return (
    pathname === DEFAULT_STAFF_PATH ||
    pathname.startsWith(`${DEFAULT_STAFF_PATH}/`)
  )
}

export function isLoginPath(pathname: string): boolean {
  return pathname === LOGIN_PATH
}

/**
 * What the proxy knows about the person making the request.
 *
 * `anonymous` means no Supabase session at all. The other states all have a
 * session and differ only in what the `profiles` row says.
 */
export type SessionProfileState =
  | 'anonymous'
  | 'active'
  | 'inactive'
  | 'missing'
  | 'unavailable'

/**
 * Classifies a session plus its profile lookup.
 *
 * A failed lookup is never reported as an inactive account: `unavailable` is
 * its own state, so a database or RLS problem cannot be mistaken for a
 * deliberate deactivation.
 */
export function profileStateFor(input: {
  hasUser: boolean
  profile?: { status: string } | null
  lookupFailed?: boolean
}): SessionProfileState {
  if (!input.hasUser) return 'anonymous'
  if (input.lookupFailed) return 'unavailable'
  if (!input.profile) return 'missing'
  return input.profile.status === 'active' ? 'active' : 'inactive'
}

/**
 * Where an unauthenticated request to a staff route must go, or null.
 *
 * Only a request with no session is redirected here. A signed-in visitor is
 * left to `requireUser()`, which is the one place that decides whether their
 * profile allows access. Redirecting signed-in users from this side as well is
 * exactly what used to make the proxy and `requireUser()` bounce a person with
 * an inactive profile between `/staff` and `/login` forever.
 */
export function staffAreaRedirect(
  hasSession: boolean,
  pathname: string,
  search: string,
): string | null {
  if (hasSession) return null
  if (!isStaffPath(pathname)) return null

  const requested = `${pathname}${search}`
  return `${LOGIN_PATH}?next=${encodeURIComponent(safeNextPath(requested))}`
}

/**
 * Where a signed-in visitor to the login screen must go, or null.
 *
 * Only `active` is sent onward. An inactive, missing or unavailable profile
 * stays on the login screen so the loop `/login -> /staff -> /login` cannot
 * start; the person can read the page, and a sign-in attempt answers with the
 * inactive or retry message.
 *
 * Only GET is redirected. A server action posts to `/login`, and redirecting
 * that request would throw away the submitted form.
 */
export function signedInRedirect(
  state: SessionProfileState,
  method: string,
  pathname: string,
  next: string | null,
): string | null {
  if (state !== 'active') return null
  if (method.toUpperCase() !== 'GET') return null
  if (!isLoginPath(pathname)) return null

  return safeNextPath(next)
}

/**
 * What the login screen itself should do for a visitor who reached it.
 *
 * `redirect` means the visitor has an active profile and should be sent on to
 * the returned destination. `unavailable` means they have a session but the
 * profile lookup failed, so the screen shows a neutral retry message instead of
 * guessing at their access. `form` means render the login form.
 */
export type LoginScreenOutcome =
  | { kind: 'redirect'; destination: string }
  | { kind: 'unavailable' }
  | { kind: 'form' }

/**
 * Decides what `src/app/login/page.tsx` renders.
 *
 * The redirect decision is delegated to `signedInRedirect()`, so the `next`
 * value is validated in one place and the page never builds a destination
 * itself. Because the decision lives here, it is covered by `npm test` even
 * though the page reads cookies and cannot run under the Node test runner.
 */
export function loginScreenOutcome(
  state: SessionProfileState,
  method: string,
  next: string | null,
): LoginScreenOutcome {
  const destination = signedInRedirect(state, method, LOGIN_PATH, next)
  if (destination) return { kind: 'redirect', destination }

  // A session whose profile could not be read is not an inactive account and
  // is not sent anywhere; the screen explains that the check can be retried.
  if (state === 'unavailable') return { kind: 'unavailable' }

  return { kind: 'form' }
}

/**
 * Carries rotated session cookies from the refresh response onto a redirect.
 *
 * Typed structurally so the copy can be exercised without a Next.js runtime;
 * `NextResponse` satisfies both shapes.
 */
export function copySessionCookies<T extends { name: string; value: string }>(
  source: { cookies: { getAll(): T[] } },
  target: { cookies: { set(cookie: T): unknown } },
): void {
  for (const cookie of source.cookies.getAll()) {
    target.cookies.set(cookie)
  }
}
