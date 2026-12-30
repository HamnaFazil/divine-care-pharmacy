import type { Metadata } from 'next'
import Image from 'next/image'
import { redirect } from 'next/navigation'

import { LoginForm } from '@/components/auth/LoginForm'
import { getSessionUserState } from '@/lib/auth'
import { SESSION_CHECK_UNAVAILABLE_MESSAGE } from '@/lib/auth-errors'
import { loginScreenOutcome, safeNextPath } from '@/lib/route-guard'

// Next.js 16 Cache Components: reading `searchParams` cannot be part of a
// prerendered static shell, so this route blocks on the server. Without this
// line `npm run build` fails with blocking-prerender-dynamic.
export const instant = false

export const metadata: Metadata = {
  title: 'Staff login | Divine Care Pharmacy',
  robots: { index: false, follow: false },
}

/**
 * Decides on the server what a visitor to `/login` sees.
 *
 * The proxy only refreshes the session, so this page owns the active-profile
 * redirect. Keeping it here means the proxy never reads `profiles`, and the
 * loop `/staff` → `/login` → `/staff` cannot start: only an `active` profile is
 * sent onward, and an inactive, missing or unreadable profile simply renders
 * the form.
 */
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const { next } = await searchParams

  // One session and profile read for the whole render; the outcome decides
  // whether it is a redirect, a retry notice or the form. A page render is
  // always a GET, so a submitted form (a server action POST) never reaches it.
  const outcome = loginScreenOutcome(
    (await getSessionUserState()).state,
    'GET',
    next ?? null,
  )

  if (outcome.kind === 'redirect') redirect(outcome.destination)

  const safeNext = next ? safeNextPath(next) : undefined

  return (
    <main className="bg-brand-light-green flex min-h-screen items-center justify-center p-4">
      <section className="border-brand-green/25 w-full max-w-[400px] rounded-2xl border bg-white p-6 shadow-sm">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <Image
            src="/logo.png"
            alt="Divine Care Pharmacy logo"
            width={72}
            height={72}
            priority
            className="h-16 w-16 object-contain"
          />
          <Image
            src="/wordmark.png"
            alt="Divine Care Pharmacy"
            width={280}
            height={72}
            priority
            className="h-auto w-full object-contain"
          />
          <h1 className="text-brand-dark-green text-xl font-semibold">
            Staff Login
          </h1>
        </div>

        {outcome.kind === 'unavailable' ? (
          <p
            role="alert"
            className="mb-4 rounded-md bg-amber-50 p-3 text-center text-sm text-amber-700"
          >
            {SESSION_CHECK_UNAVAILABLE_MESSAGE}
          </p>
        ) : null}

        {safeNext ? (
          <p className="text-brand-dark-green mb-4 text-center text-sm">
            Please log in to continue
          </p>
        ) : null}

        <LoginForm next={safeNext} />

        <p className="mt-4 text-center text-sm text-slate-600">
          Forgot your password? Ask the owner for a temporary password.
        </p>
      </section>
    </main>
  )
}
