'use client'

import type { LucideIcon } from 'lucide-react'
import {
  CalendarDays,
  LayoutDashboard,
  Package,
  TriangleAlert,
  Warehouse,
} from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { isActivePath, NAV_ITEMS } from '@/components/shell/nav'
import { cn } from '@/lib/utils'

const ICONS: Record<string, LucideIcon> = {
  '/staff': LayoutDashboard,
  '/staff/appointments': CalendarDays,
  '/staff/products': Package,
  '/staff/stock': Warehouse,
  '/staff/low-stock': TriangleAlert,
}

/**
 * The list of staff pages, in Work Guide order.
 *
 * The active item has a light-green background, a green left bar and bold
 * green text. `onNavigate` lets the phone menu close after a link is chosen.
 */
export function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()

  return (
    <nav aria-label="Staff pages" className="flex flex-col gap-1">
      {NAV_ITEMS.map((item) => {
        const Icon = ICONS[item.href] ?? LayoutDashboard
        const active = isActivePath(pathname, item.href)

        if (!item.enabled) {
          return (
            <span
              key={item.href}
              aria-disabled="true"
              title="Coming soon"
              className="flex cursor-not-allowed items-center gap-2 border-l-4 border-transparent px-3 py-2 text-sm text-slate-400 select-none"
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden />
              <span className="truncate">{item.label}</span>
              <span className="ml-auto shrink-0 rounded-full border border-slate-200 bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-500">
                Coming soon
              </span>
            </span>
          )
        }

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            onClick={onNavigate}
            className={cn(
              'flex items-center gap-2 border-l-4 px-3 py-2 text-sm transition-colors',
              active
                ? 'border-primary bg-brand-light-green text-brand-dark-green font-semibold'
                : 'hover:bg-muted border-transparent text-slate-700',
            )}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden />
            <span>{item.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}

/** Desktop sidebar. On a phone the Topbar menu button opens the same links. */
export function Sidebar() {
  return (
    <aside className="hidden w-60 shrink-0 border-r bg-white p-4 md:flex md:flex-col print:hidden">
      <Link
        href="/staff"
        className="text-brand-dark-green mb-4 px-2 text-lg font-semibold"
      >
        Divine Care Pharmacy
      </Link>
      <NavLinks />
    </aside>
  )
}
