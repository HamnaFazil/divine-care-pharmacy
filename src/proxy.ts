import { type NextRequest } from 'next/server'

import { updateSession } from '@/lib/supabase/middleware'

export async function proxy(request: NextRequest) {
  return updateSession(request)
}

export const config = {
  /*
   * Only the routes that actually read the session run through Supabase: the
   * staff area (protected) and the login screen (cookie rotation). Public pages
   * skip this entirely, so they stay static and are not slowed down by an auth
   * round trip.
   */
  matcher: ['/staff/:path*', '/login'],
}
