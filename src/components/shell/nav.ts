/** Sidebar links and page titles, shared by the sidebar and the top bar. */

export type NavItem = {
  href: string
  label: string
  /** Set to true when the page exists and the link can open it. */
  enabled: boolean
}

export const NAV_ITEMS: NavItem[] = [
  { href: '/staff', label: 'Dashboard', enabled: true },
  { href: '/staff/appointments', label: 'Appointments', enabled: false },
  { href: '/staff/products', label: 'Products', enabled: false },
  { href: '/staff/stock', label: 'Stock', enabled: false },
  { href: '/staff/low-stock', label: 'Low Stock', enabled: false },
]

/** True when the current page is this link or one of its children. */
export function isActivePath(pathname: string, href: string): boolean {
  if (href === '/staff') return pathname === '/staff'
  return pathname === href || pathname.startsWith(`${href}/`)
}

/** The page area title for the current path, for example `Appointments`. */
export function titleForPath(pathname: string): string {
  const match = [...NAV_ITEMS]
    .reverse()
    .find((item) => item.enabled && isActivePath(pathname, item.href))
  return match?.label ?? 'Staff'
}
