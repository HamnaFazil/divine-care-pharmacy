import { PageHeader } from '@/components/shell/PageHeader'
import { TableSkeleton } from '@/components/shell/TableSkeleton'

export default function Loading() {
  return (
    <>
      <PageHeader
        title="Appointments"
        description="Review bookings and update their status."
      />
      <TableSkeleton rows={5} columns={5} />
    </>
  )
}
