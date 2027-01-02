import type { Metadata } from 'next'
import { connection } from 'next/server'
import type { ReactNode } from 'react'

import { Sidebar } from '@/components/shell/Sidebar'
import { Topbar } from '@/components/shell/Topbar'
import { requireUser } from '@/lib/auth'

// Next.js 16 Cache Components: requireUser() reads cookies(), which cannot be
// prerendered, so every staff route blocks on the server. Keep this line in the
// staff layout. See docs/pm/README.md.
export const instant = false

export const metadata: Metadata = {
  title: 'Staff | Divine Care Pharmacy',
  robots: { index: false, follow: false },
}

/**
 * Staff app shell. It checks the session once for every staff page, shows the
 * sidebar and top bar, and renders the page content on a 24 px padded
 * background.
 */
export default async function StaffLayout({
  children,
}: {
  children: ReactNode
}) {
  await connection()
  const user = await requireUser()

  return (
    <div className="bg-background flex min-h-screen">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar userName={user.fullName} />
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  )
}
