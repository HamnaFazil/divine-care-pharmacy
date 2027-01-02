import Link from 'next/link'
import { getRecentMovements } from '@/lib/stock'

export default async function RecentChanges() {
  const result = await getRecentMovements(20)
    .then((movements) => ({ ok: true as const, movements }))
    .catch(() => ({ ok: false as const }))

  const dateFormat = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Colombo',
    dateStyle: 'medium',
    timeStyle: 'short',
  })

  if (!result.ok) {
    return (
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Recent changes</h2>
        <p role="alert">Could not load recent changes.</p>
        <Link href="/staff/stock" className="underline">
          Reload stock page
        </Link>
      </section>
    )
  }

  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold">Recent changes</h2>

      {result.movements.length === 0 ? (
        <p>No stock changes yet.</p>
      ) : (
        <div className="overflow-x-auto rounded border">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b">
                <th className="p-3">Date and time</th>
                <th className="p-3">Product</th>
                <th className="p-3">Type</th>
                <th className="p-3">Change</th>
                <th className="p-3">Reason</th>
                <th className="p-3">Staff</th>
              </tr>
            </thead>

            <tbody>
              {result.movements.map((movement) => (
                <tr key={movement.id} className="border-b">
                  <td className="p-3">
                    {dateFormat.format(new Date(movement.createdAt))}
                  </td>
                  <td className="p-3">{movement.productName}</td>
                  <td className="p-3">
                    {movement.type.replaceAll('_', ' ')}
                  </td>
                  <td className="p-3">
                    {movement.change > 0 ? '+' : ''}
                    {movement.change}
                  </td>
                  <td className="p-3">{movement.reason || '—'}</td>
                  <td className="p-3">{movement.staffName}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}