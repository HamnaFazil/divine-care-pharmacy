import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

import { publicSupabaseEnv } from './env'

export async function createClient() {
  const { url, anonKey } = publicSupabaseEnv()
  const cookieStore = await cookies()

  return createServerClient(url, anonKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (cookiesToSet) => {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          )
        } catch (error) {
          // Server Components cannot write cookies. The proxy refreshes the
          // session on /staff and /login, where cookies can be written.
          // Anything else is a real fault, so surface it in development
          // instead of hiding it.
          if (process.env.NODE_ENV !== 'production') {
            console.warn('createClient: cookie could not be set', error)
          }
        }
      },
    },
  })
}
