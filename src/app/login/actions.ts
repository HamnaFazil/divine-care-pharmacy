'use server'

import { redirect } from 'next/navigation'
import { z } from 'zod'

import { createClient } from '@/lib/supabase/server'

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

export type LoginState = { error: string } | null

function messageForAuthError(error: { message: string; status?: number; code?: string }) {
  const message = error.message.toLowerCase()
  if (
    error.status === 429 ||
    error.code === 'over_request_rate_limit' ||
    message.includes('too many') ||
    message.includes('rate limit')
  ) {
    return 'Too many attempts. Please wait a few minutes and try again.'
  }
  return 'Invalid email or password'
}

export async function login(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const parsed = schema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { error: 'Invalid email or password' }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data)
  if (error || !data.user) {
    return {
      error: error
        ? messageForAuthError(error)
        : 'Invalid email or password',
    }
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('status')
    .eq('id', data.user.id)
    .single()

  if (profile?.status !== 'active') {
    await supabase.auth.signOut()
    return { error: 'This account is inactive. Please contact the owner.' }
  }

  const next = String(formData.get('next') ?? '')
  redirect(next.startsWith('/staff') ? next : '/staff')
}

export async function logout() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}
