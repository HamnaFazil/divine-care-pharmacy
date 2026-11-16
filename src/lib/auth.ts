import 'server-only'

import { redirect } from 'next/navigation'

import { createClient } from '@/lib/supabase/server'

export async function getCurrentUser() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('full_name, status')
    .eq('id', user.id)
    .single()

  if (profileError) {
    // Hardening: a missing `profiles` table or a missing profile row must not
    // look like an inactive account. The return value below is unchanged, so
    // the guide's behaviour is preserved; this only makes the cause visible.
    // See docs/pm/th-1a-contract.md before treating this as an auth failure.
    console.error('getCurrentUser: profiles lookup failed', profileError)
  }

  if (!profile || profile.status !== 'active') return null

  return {
    id: user.id,
    email: user.email ?? '',
    fullName: profile.full_name as string,
  }
}

export async function requireUser() {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  return user
}
