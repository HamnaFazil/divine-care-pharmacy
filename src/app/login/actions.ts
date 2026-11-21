'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

import {
  INACTIVE_ACCOUNT_MESSAGE,
  SERVICE_UNAVAILABLE_MESSAGE,
  kindForAuthError,
  localRateLimitMessage,
  messageForAuthError,
  type AuthFailureKind,
} from '@/lib/auth-errors'
import {
  checkLoginLimits,
  clientAddressFromHeaders,
  recordLoginFailure,
  resetLoginLimits,
} from '@/lib/rate-limit'
import { safeNextPath } from '@/lib/route-guard'
import { createClient } from '@/lib/supabase/server'
import { firstError, loginSchema } from '@/lib/validation'

export type LoginState = { error: string; kind: AuthFailureKind } | null

function failure(error: string, kind: AuthFailureKind): LoginState {
  return { error, kind }
}

export async function login(
  _previousState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
  })

  if (!parsed.success) return failure(firstError(parsed.error), 'invalid')

  const requestHeaders = await headers()
  // Null when the platform does not provide its address header. The per-client
  // bucket is then skipped rather than shared by every visitor.
  const clientAddress = clientAddressFromHeaders(requestHeaders)

  // Keyed on the email alone. Including the client address here would let an
  // attacker reset the per-account budget by rotating a forwarding header.
  const attemptKey = parsed.data.email

  const limitDecision = checkLoginLimits(attemptKey, clientAddress)
  if (!limitDecision.allowed) {
    return failure(localRateLimitMessage(limitDecision.retryAfterSeconds), 'rate')
  }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  })

  if (error || !data.user) {
    // Only a failure spends budget, so repeated successful sign-ins never lock
    // anybody out.
    recordLoginFailure(attemptKey, clientAddress)
    return failure(messageForAuthError(error), kindForAuthError(error))
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('status')
    .eq('id', data.user.id)
    .maybeSingle()

  if (profileError) {
    // A database, network or row-level-security failure is not the same thing
    // as an inactive account. The credentials were already accepted, so keep
    // the session and ask the person to retry instead of signing them out with
    // a misleading message. See docs/pm/th-1a-contract.md.
    console.error(
      'login: profiles lookup failed',
      profileError.code,
      profileError.message,
    )
    return failure(SERVICE_UNAVAILABLE_MESSAGE, 'unavailable')
  }

  // `maybeSingle()` turns "no row" into data: null / error: null, so a missing
  // profile is distinguishable from a failed query.
  if (!profile || profile.status !== 'active') {
    await supabase.auth.signOut()
    return failure(INACTIVE_ACCOUNT_MESSAGE, 'inactive')
  }

  resetLoginLimits(attemptKey, clientAddress)
  redirect(safeNextPath(String(formData.get('next') ?? '')))
}

export async function logout() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}
