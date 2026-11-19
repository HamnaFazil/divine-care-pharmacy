import 'server-only'

import { redirect } from 'next/navigation'

import { profileStateFor, loginPathWithNext } from '@/lib/route-guard'
import { createClient } from '@/lib/supabase/server'

export type CurrentUser = {
  id: string
  email: string
  fullName: string
}

/**
 * What the signed-in visitor's profile allows, in one value.
 *
 * `anonymous` means no Supabase session at all. `active` carries the usable
 * user. `inactive`, `missing` and `unavailable` all mean "no usable user", but
 * only `unavailable` means the lookup itself failed, so a caller that shows a
 * message can keep a database error distinct from a deactivated account.
 */
export type SessionUserState =
  | { state: 'anonymous' }
  | { state: 'active'; user: CurrentUser }
  | { state: 'inactive' }
  | { state: 'missing' }
  | { state: 'unavailable' }

/**
 * Reads the session and the visitor's own `profiles` row once and classifies
 * the result.
 *
 * Uses getUser(), which asks Supabase to verify the token, rather than
 * getSession(), which only decodes a cookie that the browser could forge.
 * Callers must not query `profiles` a second time: this is the single read.
 */
export async function getSessionUserState(): Promise<SessionUserState> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { state: 'anonymous' }

  // `maybeSingle()` reports "no row" as data: null / error: null, so a missing
  // profile can be told apart from a failed query.
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('full_name, status')
    .eq('id', user.id)
    .maybeSingle()

  const state = profileStateFor({
    hasUser: true,
    profile: profile as { status: string } | null,
    lookupFailed: Boolean(profileError),
  })

  if (state === 'active') {
    return {
      state: 'active',
      user: {
        id: user.id,
        email: user.email ?? '',
        fullName: (profile?.full_name as string) ?? '',
      },
    }
  }

  if (state === 'unavailable') {
    // A database, network or row-level-security failure is not an inactive
    // account. Log the code and message — never the whole error object — so the
    // cause is visible without copying account details into the log. See
    // docs/pm/th-1a-contract.md.
    console.error(
      'getCurrentUser: profiles lookup failed',
      profileError?.code,
      profileError?.message,
    )
    return { state: 'unavailable' }
  }

  if (state === 'missing') return { state: 'missing' }

  // Anything that is not active — including an unexpected status value — is
  // reported as inactive, so it never grants access.
  return { state: 'inactive' }
}

/**
 * Returns the signed-in person with an active profile, or null.
 *
 * An inactive, missing or unavailable profile all answer null: the caller only
 * needs to know whether the visitor may use the staff area.
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const result = await getSessionUserState()
  return result.state === 'active' ? result.user : null
}

/**
 * Same as getCurrentUser(), but sends the visitor to the login screen when
 * there is no active user. An optional path is carried through as `next`, and
 * is validated before it is placed in the URL.
 */
export async function requireUser(nextPath?: string): Promise<CurrentUser> {
  const user = await getCurrentUser()

  if (!user) {
    // The destination is validated and encoded in one place; see
    // loginPathWithNext() and safeNextPath().
    redirect(loginPathWithNext(nextPath))
  }

  return user
}
