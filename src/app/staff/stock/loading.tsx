import { TableSkeleton } from '@/components/shell/TableSkeleton'

export default function StockLoading() {
  return (
    <section className="space-y-4 p-4 md:p-6">
      <h1 className="text-2xl font-semibold">Stock</h1>
      <TableSkeleton rows={5} columns={5} />
    </section>
  )
}