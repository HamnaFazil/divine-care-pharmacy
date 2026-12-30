import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

import {
  SESSION_HEADERS_TO_PRESERVE,
  copySessionCookies,
  staffAreaRedirect,
} from '@/lib/route-guard'
import { publicSupabaseEnv } from '@/lib/supabase/env'

/**
 * Refreshes the Supabase session and protects the staff area.
 *
 * This function reads only the session, never `profiles`: a signed-in visitor is
 * always left to `requireUser()`, the single place that decides whether their
 * profile allows access. Deciding here as well is what used to bounce a person
 * with an inactive profile between `/staff` and `/login`.
 *
 * The navigation rules live in `src/lib/route-guard.ts`; this function only
 * wires them to responses. Only `/staff` and `/login` are matched by the proxy,
 * so public pages never pay for an auth round trip.
 */
export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })
  const { url, anonKey } = publicSupabaseEnv()

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        )
        supabaseResponse = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options),
        )
        // `headers` is not part of the documented cookie shape and is not
        // guaranteed by every @supabase/ssr version, so guard before iterating.
        Object.entries(headers ?? {}).forEach(([key, value]) =>
          supabaseResponse.headers.set(key, value),
        )
      },
    },
  })

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { pathname, search } = request.nextUrl

  // No session at all on a staff route: send them to the login screen with the
  // page they asked for. A signed-in visitor is never redirected from here, so
  // this side cannot fight with requireUser().
  const loginDestination = staffAreaRedirect(Boolean(user), pathname, search)
  if (loginDestination) {
    const redirectResponse = NextResponse.redirect(
      new URL(loginDestination, request.url),
    )
    copySessionCookies(supabaseResponse, redirectResponse)
    for (const header of SESSION_HEADERS_TO_PRESERVE) {
      const value = supabaseResponse.headers.get(header)
      if (value) redirectResponse.headers.set(header, value)
    }
    return redirectResponse
  }

  // Everything else keeps the refreshed cookies and continues to the route.
  // `/login` needs them too: its page decides on the active-profile redirect,
  // and it must see the session this refresh just rotated.
  return supabaseResponse
}
