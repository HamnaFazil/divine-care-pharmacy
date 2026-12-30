export type SupabasePublicEnv = {
  url: string
  anonKey: string
}

/**
 * Reads the two public Supabase values.
 *
 * They are inlined at build time, so a missing pair would otherwise surface as
 * an opaque "fetch failed" far from the cause. Failing here names the variables
 * and points at `.env.example`.
 */
export function publicSupabaseEnv(): SupabasePublicEnv {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!url || !anonKey) {
    throw new Error(
      'Supabase is not configured. Copy .env.example to .env.local and set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.',
    )
  }

  return { url, anonKey }
}
