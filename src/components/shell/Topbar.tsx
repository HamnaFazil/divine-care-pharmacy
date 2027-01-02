'use client'

import { Menu } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { useState } from 'react'

import { LogoutButton } from '@/components/auth/LogoutButton'
import { NavLinks } from '@/components/shell/Sidebar'
import { titleForPath } from '@/components/shell/nav'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'

/**
 * Top bar of the staff shell: the page area title, the signed-in person's
 * name and the log out button. On a phone a menu button opens the sidebar
 * links in a Sheet.
 */
export function Topbar({ userName }: { userName: string }) {
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b bg-white px-4 print:hidden">
      <div className="flex min-w-0 items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          aria-label="Open menu"
          onClick={() => setMenuOpen(true)}
        >
          <Menu aria-hidden />
        </Button>
        <span className="text-brand-dark-green truncate text-lg font-semibold">
          {titleForPath(pathname)}
        </span>
      </div>

      <div className="flex min-w-0 items-center gap-3">
        <span className="max-w-24 truncate text-xs text-slate-600 sm:max-w-48 sm:text-sm">
          <span className="hidden sm:inline">Signed in as </span>
          {userName}
        </span>
        <LogoutButton />
      </div>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="w-64 p-4">
          <SheetHeader className="p-0">
            <SheetTitle className="text-brand-dark-green pr-8">
              Divine Care Pharmacy
            </SheetTitle>
          </SheetHeader>
          <NavLinks onNavigate={() => setMenuOpen(false)} />
        </SheetContent>
      </Sheet>
    </header>
  )
}
