import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

import {
  DEFAULT_STAFF_PATH,
  LOGIN_PATH,
  SESSION_HEADERS_TO_PRESERVE,
  copySessionCookies,
  isLoginPath,
  isStaffPath,
  loginPathWithNext,
  loginScreenOutcome,
  profileStateFor,
  safeNextPath,
  signedInRedirect,
  staffAreaRedirect,
} from '../src/lib/route-guard.ts'

test('the route-guard module loads under the existing test runner', () => {
  // The import above is the real assertion: this module has no relative or
  // Next.js imports, so `node --test` resolves it with no loader or bundler.
  assert.equal(typeof safeNextPath, 'function')
  assert.equal(typeof staffAreaRedirect, 'function')
  assert.equal(typeof signedInRedirect, 'function')
  assert.equal(typeof profileStateFor, 'function')
  assert.equal(DEFAULT_STAFF_PATH, '/staff')
  assert.equal(LOGIN_PATH, '/login')
})

test('sends an unauthenticated visitor from /staff to the login screen', () => {
  assert.equal(
    staffAreaRedirect(false, '/staff', ''),
    `${LOGIN_PATH}?next=${encodeURIComponent(DEFAULT_STAFF_PATH)}`,
  )
})

test('keeps the requested path and query in the return destination', () => {
  const destination = staffAreaRedirect(
    false,
    '/staff/appointments',
    '?tab=pending&page=2',
  )

  assert.equal(
    destination,
    '/login?next=%2Fstaff%2Fappointments%3Ftab%3Dpending%26page%3D2',
  )

  const next = new URL(destination as string, 'http://localhost:3000')
  assert.equal(next.pathname, '/login')
  assert.equal(
    next.searchParams.get('next'),
    '/staff/appointments?tab=pending&page=2',
  )
})

test('guards nested staff routes and nothing else', () => {
  assert.equal(isStaffPath('/staff'), true)
  assert.equal(isStaffPath('/staff/'), true)
  assert.equal(isStaffPath('/staff/appointments/42'), true)

  for (const path of [
    '/staffish',
    '/staffing',
    '/staff-area',
    '/staff-directory',
    '/',
    '/login',
  ]) {
    assert.equal(isStaffPath(path), false, `${path} must not be a staff path`)
    assert.equal(
      staffAreaRedirect(false, path, ''),
      null,
      `${path} must not redirect to login`,
    )
  }
})

test('never redirects a signed-in visitor away from a staff route', () => {
  // The proxy leaves the profile decision to requireUser(); doing it here as
  // well is what used to create the /staff <-> /login loop.
  assert.equal(staffAreaRedirect(true, '/staff', ''), null)
  assert.equal(staffAreaRedirect(true, '/staff/appointments', '?tab=1'), null)
})

test('classifies the session and profile into one state', () => {
  assert.equal(profileStateFor({ hasUser: false }), 'anonymous')
  assert.equal(
    profileStateFor({ hasUser: true, profile: { status: 'active' } }),
    'active',
  )
  assert.equal(
    profileStateFor({ hasUser: true, profile: { status: 'inactive' } }),
    'inactive',
  )
  // An unexpected status value is not active, so it must not grant access.
  assert.equal(
    profileStateFor({ hasUser: true, profile: { status: 'Active' } }),
    'inactive',
  )
  assert.equal(profileStateFor({ hasUser: true, profile: null }), 'missing')
  // A failed lookup is its own state, never "inactive".
  assert.equal(
    profileStateFor({ hasUser: true, profile: null, lookupFailed: true }),
    'unavailable',
  )
  assert.equal(
    profileStateFor({
      hasUser: true,
      profile: { status: 'active' },
      lookupFailed: true,
    }),
    'unavailable',
  )
})

test('sends an active profile from /login to the default workspace', () => {
  assert.equal(
    signedInRedirect('active', 'GET', '/login', null),
    DEFAULT_STAFF_PATH,
  )
})

test('sends an active profile from /login to its safe return destination', () => {
  assert.equal(
    signedInRedirect('active', 'GET', '/login', '/staff/appointments?tab=1'),
    '/staff/appointments?tab=1',
  )
})

test('an inactive profile stays on the login screen', () => {
  const state = profileStateFor({ hasUser: true, profile: { status: 'inactive' } })
  assert.equal(state, 'inactive')
  assert.equal(signedInRedirect(state, 'GET', '/login', null), null)
  assert.equal(signedInRedirect(state, 'GET', '/login', '/staff'), null)
})

test('a missing profile stays on the login screen', () => {
  const state = profileStateFor({ hasUser: true, profile: null })
  assert.equal(state, 'missing')
  assert.equal(signedInRedirect(state, 'GET', '/login', null), null)
  assert.equal(signedInRedirect(state, 'GET', '/login', '/staff/stock'), null)
})

test('a profile lookup failure stays on the login screen', () => {
  const state = profileStateFor({
    hasUser: true,
    profile: null,
    lookupFailed: true,
  })
  assert.equal(state, 'unavailable')
  assert.equal(signedInRedirect(state, 'GET', '/login', null), null)
  assert.equal(signedInRedirect(state, 'GET', '/login', '/staff'), null)
})

test('rejects unsafe return destinations on /login', () => {
  for (const unsafe of [
    'https://evil.example',
    '//evil.example/staff',
    '/\\evil.example',
    '/staff\\..\\evil',
    '/admin',
    '/staffish',
  ]) {
    assert.equal(
      signedInRedirect('active', 'GET', '/login', unsafe),
      DEFAULT_STAFF_PATH,
      `${unsafe} must fall back to the staff area`,
    )
  }
})

test('leaves POST server actions alone', () => {
  assert.equal(signedInRedirect('active', 'POST', '/login', null), null)
  assert.equal(signedInRedirect('active', 'post', '/login', '/staff'), null)
  assert.equal(signedInRedirect('active', 'POST', '/staff', null), null)
  assert.equal(staffAreaRedirect(true, '/staff', ''), null)
})

test('an unauthenticated visitor is never sent to their workspace', () => {
  assert.equal(signedInRedirect('anonymous', 'GET', '/login', null), null)
  assert.equal(signedInRedirect('anonymous', 'GET', '/login', '/staff'), null)
})

test('an inactive profile on /staff is not bounced indefinitely', () => {
  const state = profileStateFor({ hasUser: true, profile: { status: 'inactive' } })

  // Step 1: the proxy sees a session and does not redirect away from /staff.
  assert.equal(staffAreaRedirect(true, '/staff', ''), null)

  // Step 2: requireUser() sends the person to /login for the requested page.
  const toLogin = loginPathWithNext('/staff')
  assert.equal(toLogin, '/login?next=%2Fstaff')

  // Step 3: the login screen does not send them back, so the chain stops here.
  assert.equal(signedInRedirect(state, 'GET', '/login', '/staff'), null)
})

test('the guard cannot produce a redirect loop', () => {
  assert.notEqual(signedInRedirect('active', 'GET', '/login', null), LOGIN_PATH)
  assert.notEqual(signedInRedirect('active', 'GET', '/login', '/login'), LOGIN_PATH)

  // An unauthenticated visitor sent to /login is not redirected again.
  const loginDestination = staffAreaRedirect(false, '/staff', '') as string
  assert.ok(loginDestination.startsWith(LOGIN_PATH))
  assert.equal(staffAreaRedirect(false, LOGIN_PATH, ''), null)

  // A signed-in visitor already in the staff area is not redirected.
  assert.equal(signedInRedirect('active', 'GET', '/staff', '/staff'), null)
  assert.equal(isLoginPath('/staff'), false)

  // Every non-active state stops at /login.
  for (const state of ['anonymous', 'inactive', 'missing', 'unavailable'] as const) {
    assert.equal(signedInRedirect(state, 'GET', '/login', null), null)
  }
})

test('copies rotated session cookies onto the redirect response', () => {
  const rotated = [
    { name: 'sb-access-token', value: 'access' },
    { name: 'sb-refresh-token', value: 'refresh' },
  ]
  const received: Array<{ name: string; value: string }> = []

  copySessionCookies(
    { cookies: { getAll: () => rotated } },
    {
      cookies: {
        set: (cookie: { name: string; value: string }) => {
          received.push(cookie)
        },
      },
    },
  )

  assert.deepEqual(received, rotated)
  assert.deepEqual(SESSION_HEADERS_TO_PRESERVE, [
    'cache-control',
    'expires',
    'pragma',
  ])
})

test('copies nothing when the session was not refreshed', () => {
  const received: Array<{ name: string; value: string }> = []

  copySessionCookies(
    { cookies: { getAll: () => [] } },
    {
      cookies: {
        set: (cookie: { name: string; value: string }) => {
          received.push(cookie)
        },
      },
    },
  )

  assert.deepEqual(received, [])
})

test('the login link built for requireUser stays on-site', () => {
  assert.equal(loginPathWithNext(), LOGIN_PATH)
  assert.equal(loginPathWithNext('/staff'), '/login?next=%2Fstaff')
  assert.equal(
    loginPathWithNext('/staff/stock?low=1'),
    '/login?next=%2Fstaff%2Fstock%3Flow%3D1',
  )
  assert.equal(loginPathWithNext('https://evil.example'), '/login?next=%2Fstaff')
})

test('the login screen sends an active profile to its workspace', () => {
  assert.deepEqual(loginScreenOutcome('active', 'GET', null), {
    kind: 'redirect',
    destination: DEFAULT_STAFF_PATH,
  })
  assert.deepEqual(loginScreenOutcome('active', 'GET', '/staff/stock?low=1'), {
    kind: 'redirect',
    destination: '/staff/stock?low=1',
  })
})

test('the login screen renders the form for every non-active state', () => {
  for (const state of ['anonymous', 'inactive', 'missing'] as const) {
    assert.deepEqual(
      loginScreenOutcome(state, 'GET', '/staff'),
      { kind: 'form' },
      `${state} must render the form, never redirect`,
    )
  }
})

test('the login screen shows a retry notice when the lookup failed', () => {
  const outcome = loginScreenOutcome('unavailable', 'GET', '/staff')
  assert.deepEqual(outcome, { kind: 'unavailable' })
  // No destination at all, so the notice cannot start a loop.
  assert.equal('destination' in outcome, false)
})

test('the login screen decision never loops and never redirects a POST', () => {
  for (const state of [
    'anonymous',
    'active',
    'inactive',
    'missing',
    'unavailable',
  ] as const) {
    const outcome = loginScreenOutcome(state, 'GET', LOGIN_PATH)
    if (outcome.kind === 'redirect') {
      assert.notEqual(outcome.destination, LOGIN_PATH, `${state} loops on /login`)
    }
  }

  // The page render is a GET; a submitted form posts to the server action,
  // which never reaches this decision.
  assert.deepEqual(loginScreenOutcome('active', 'POST', '/staff'), {
    kind: 'form',
  })
})

test('the login screen validates next before redirecting', () => {
  for (const unsafe of [
    'https://evil.example',
    '//evil.example/staff',
    '/\\evil.example',
    '/admin',
    '/staffish',
  ]) {
    const outcome = loginScreenOutcome('active', 'GET', unsafe)
    assert.deepEqual(
      outcome,
      { kind: 'redirect', destination: DEFAULT_STAFF_PATH },
      `${unsafe} must fall back to the staff area`,
    )
  }
})

test('the proxy does not read profiles', () => {
  // Regression guard for the architecture decision: the session proxy refreshes
  // cookies and protects /staff for signed-out visitors only. The profile
  // decision belongs to requireUser() and the login page.
  const proxySource = readFileSync(
    new URL('../src/lib/supabase/middleware.ts', import.meta.url),
    'utf8',
  )

  assert.equal(proxySource.includes("from('profiles')"), false)
  assert.equal(proxySource.includes('profileStateFor'), false)
  assert.equal(proxySource.includes('signedInRedirect'), false)
  assert.equal(proxySource.includes('select('), false)
  assert.ok(proxySource.includes('staffAreaRedirect'))
})
