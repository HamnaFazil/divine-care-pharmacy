import { EmptyState } from '@/components/shell/EmptyState'
import { PageHeader } from '@/components/shell/PageHeader'
import { requireUser } from '@/lib/auth'

// Next.js 16 Cache Components: requireUser() reads cookies(), which cannot be
// prerendered, so this page blocks on the server.
export const instant = false

/**
 * Staff dashboard placeholder. The real dashboard is built in TH-3.
 */
export default async function StaffPage() {
  await requireUser()

  return (
    <>
      <PageHeader title="Dashboard" />
      <EmptyState message="Dashboard coming soon." />
    </>
  )
}
