import 'server-only'

import { createClient } from '@supabase/supabase-js'

/**
 * Service-role client. This is the only place the service-role key is read.
 *
 * `server-only` makes a client-side import a build error, and the guard below
 * turns a missing key into a named failure instead of a request that quietly
 * acts as an anonymous user.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!url || !serviceRoleKey) {
    throw new Error(
      'createAdminClient requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY. The service-role key is server-only and must never be exposed to the browser.',
    )
  }

  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
