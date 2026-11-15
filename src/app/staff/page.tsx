import { requireUser } from '@/lib/auth'

export default async function StaffPage() {
  const user = await requireUser()

  return (
    <main className="p-6">
      <h1 className="text-2xl font-semibold text-[#0B4D12]">Staff</h1>
      <p className="mt-2">Signed in as {user.fullName}</p>
    </main>
  )
}
