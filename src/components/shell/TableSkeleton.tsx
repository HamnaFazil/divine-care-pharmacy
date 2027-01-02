import { Skeleton } from '@/components/ui/skeleton'

/**
 * Placeholder rows shown while a table is loading.
 */
export function TableSkeleton({
  rows = 5,
  columns = 4,
}: {
  rows?: number
  columns?: number
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="overflow-hidden rounded-xl border bg-white"
    >
      <span className="sr-only">Loading…</span>
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div
          key={rowIndex}
          aria-hidden
          className="flex items-center gap-4 border-b p-3 last:border-b-0"
        >
          {Array.from({ length: columns }).map((__, colIndex) => (
            <Skeleton key={colIndex} className="h-4 flex-1" />
          ))}
        </div>
      ))}
    </div>
  )
}
