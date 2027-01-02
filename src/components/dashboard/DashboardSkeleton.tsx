import { Skeleton } from '@/components/ui/skeleton'

/** Placeholder cards shown while the dashboard queries run. */
export function DashboardSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading dashboard"
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      <span className="sr-only">Loading dashboard…</span>
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          aria-hidden
          className="rounded-xl bg-white p-5 ring-1 ring-slate-200"
        >
          <Skeleton className="h-4 w-32" />
          <Skeleton className="mt-4 h-8 w-16" />
          <Skeleton className="mt-3 h-4 w-full" />
        </div>
      ))}
    </div>
  )
}
