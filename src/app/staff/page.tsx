import type { Metadata } from 'next'

import { requireUser } from '@/lib/auth'

// Next.js 16 Cache Components: requireUser() reads cookies(), which cannot be
// prerendered, so this route blocks on the server. Keep this line in the real
// staff layout or page when this temporary page is replaced.
export const instant = false

export const metadata: Metadata = {
  title: 'Staff | Divine Care Pharmacy',
  robots: { index: false, follow: false },
}

export default async function StaffPage() {
  const user = await requireUser('/staff')

  return (
    <main className="p-6">
      <h1 className="text-brand-dark-green text-2xl font-semibold">Staff</h1>
      <p className="mt-2">Signed in as {user.fullName}</p>
    </main>
  )
}
