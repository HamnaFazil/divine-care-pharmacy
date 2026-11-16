import Image from 'next/image'

import { LoginForm } from '@/components/auth/LoginForm'

// Next.js 16 Cache Components: reading `searchParams` cannot be part of a
// prerendered static shell, so this route blocks on the server. Without this
// line `npm run build` fails with blocking-prerender-dynamic.
// See docs/pm/README.md before changing it.
export const instant = false

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const { next } = await searchParams
  const redirected = Boolean(next)

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F8F9FA] p-4">
      <section className="w-full max-w-[400px] rounded-xl bg-white p-6 shadow-sm">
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
          <h1 className="text-xl font-semibold text-[#0B4D12]">Staff Login</h1>
        </div>

        {redirected ? (
          <p className="mb-4 text-center text-sm text-[#0B4D12]">
            Please log in to continue
          </p>
        ) : null}

        <LoginForm next={next} />

        <p className="mt-4 text-center text-sm text-slate-600">
          Forgot your password? Ask the owner for a temporary password.
        </p>
      </section>
    </main>
  )
}
