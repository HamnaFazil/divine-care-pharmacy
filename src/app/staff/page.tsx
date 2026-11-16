import { requireUser } from '@/lib/auth'

// Next.js 16 Cache Components: requireUser() reads cookies(), which cannot be
// prerendered, so this route blocks on the server. Keep this line in the real
// staff layout or page when this temporary page is replaced.
// See docs/pm/README.md before changing it.
export const instant = false

export default async function StaffPage() {
  const user = await requireUser()

  return (
    <main className="p-6">
      <h1 className="text-2xl font-semibold text-[#0B4D12]">Staff</h1>
      <p className="mt-2">Signed in as {user.fullName}</p>
    </main>
  )
}
