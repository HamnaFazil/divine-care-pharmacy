import type { Metadata } from 'next'
import Link from 'next/link'
import { connection } from 'next/server'
import { Suspense } from 'react'

import { DashboardSkeleton } from '@/components/dashboard/DashboardSkeleton'
import { RetryButton } from '@/components/dashboard/RetryButton'
import { PageHeader } from '@/components/shell/PageHeader'
import { requireUser } from '@/lib/auth'
import {
  buildDashboardCards,
  countStockLevels,
  type StockRow,
} from '@/lib/dashboard'
import { formatDate, todayInColombo } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'
import { cn } from '@/lib/utils'

// Next.js 16 Cache Components: requireUser() reads cookies(), which cannot be
// prerendered, so this page blocks on the server.
export const instant = false

export const metadata: Metadata = {
  title: 'Dashboard | Divine Care Pharmacy',
}

const HEADER_DESCRIPTION = 'Today at a glance.'

async function DashboardContent() {
  await connection()
  const supabase = await createClient()
  const today = todayInColombo()

  const [todayResult, pendingResult, stockResult] = await Promise.all([
    supabase
      .from('appointments')
      .select('id', { count: 'exact', head: true })
      .eq('appointment_date', today),
    supabase
      .from('appointments')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'pending'),
    supabase
      .from('stock_levels')
      .select('product_id, current_stock, reorder_level, is_active'),
  ])

  if (todayResult.error || pendingResult.error || stockResult.error) {
    const error =
      todayResult.error || pendingResult.error || stockResult.error
    console.error(
      'DashboardPage: summary query failed',
      error?.code,
      error?.message,
    )
    return (
      <div
        role="alert"
        className="flex flex-col items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
      >
        <p>Could not load the dashboard summary. Please try again.</p>
        <RetryButton />
      </div>
    )
  }

  const stockCounts = countStockLevels(
    (stockResult.data ?? []) as StockRow[],
  )

  const cards = buildDashboardCards({
    today,
    todayAppointments: todayResult.count ?? 0,
    pendingAppointments: pendingResult.count ?? 0,
    lowStock: stockCounts.lowStock,
    outOfStock: stockCounts.outOfStock,
  })

  return (
    <>
      <p className="mb-4 text-sm text-slate-600">
        Showing counts for {formatDate(today)} (Asia/Colombo).
      </p>

      <section
        aria-label="Dashboard summary"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {cards.map((card) => {
          const content = (
            <>
              <h2 className="text-sm font-medium text-slate-600">
                {card.title}
              </h2>
              <p className="mt-2 text-3xl font-semibold text-brand-dark-green">
                {card.value}
              </p>
              <p className="mt-2 text-sm text-slate-600">
                {card.description}
              </p>
              {card.value === 0 ? (
                <p className="mt-2 text-sm font-medium text-slate-500">
                  Nothing to show now.
                </p>
              ) : null}
            </>
          )

          const baseClass =
            'block min-w-0 rounded-xl bg-white p-5 ring-1 ring-slate-200'

          return card.href ? (
            <Link
              key={card.key}
              href={card.href}
              className={cn(
                baseClass,
                'transition-colors hover:bg-brand-light-green/40 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
              )}
            >
              {content}
            </Link>
          ) : (
            <article key={card.key} className={baseClass}>
              {content}
            </article>
          )
        })}
      </section>
    </>
  )
}

/**
 * Staff dashboard. It shows four real summary counts from Supabase. Rows are
 * read with the signed-in client, so the existing row-level security rules
 * apply. The service-role key is never used here.
 */
export default async function StaffPage() {
  await requireUser()

  return (
    <>
      <PageHeader title="Dashboard" description={HEADER_DESCRIPTION} />
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent />
      </Suspense>
    </>
  )
}
