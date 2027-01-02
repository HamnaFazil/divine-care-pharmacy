'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { MenuIcon, Phone } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { pharmacy } from '@/lib/pharmacy-info'
import { cn } from '@/lib/utils'

const links = [
  { href: '/', label: 'Home' },
  { href: '/services', label: 'Services' },
  { href: '/contact', label: 'Contact' },
]

function isActive(pathname: string, href: string) {
  if (href === '/') return pathname === '/'
  return pathname === href || pathname.startsWith(`${href}/`)
}

const focusRing =
  'focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50'

export function Header() {
  const pathname = usePathname()

  return (
    <header className="sticky top-0 z-40 border-b border-brand-green/10 bg-white/95 backdrop-blur supports-backdrop-filter:bg-white/85">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className={cn(
            'flex min-w-0 items-center gap-2.5 rounded-md',
            focusRing,
          )}
        >
          <Image
            src="/logo.png"
            alt="Divine Care Pharmacy logo"
            width={36}
            height={36}
            className="size-9 shrink-0 rounded-lg object-contain"
            priority
          />
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="truncate font-heading text-sm font-semibold text-brand-dark-green sm:text-lg">
              {pharmacy.name}
            </span>
            <span className="truncate font-tamil text-[11px] font-medium text-brand-green sm:text-xs">
              {pharmacy.nameTamil}
            </span>
          </span>
        </Link>

        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-1 md:flex"
        >
          {links.map((link) => {
            const active = isActive(pathname, link.href)
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'rounded-md px-3 py-2 text-sm font-medium transition-colors',
                  focusRing,
                  active
                    ? 'bg-brand-light-green text-brand-dark-green'
                    : 'text-foreground/75 hover:bg-brand-light-green hover:text-brand-dark-green',
                )}
              >
                {link.label}
              </Link>
            )
          })}
        </nav>

        <div className="flex items-center gap-2">
          <span className="hidden md:inline-flex">
            <Link
              href="/book"
              className={buttonVariants({ className: 'h-10 px-4' })}
            >
              Book Appointment
            </Link>
          </span>

          <Sheet>
            <SheetTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-10 text-brand-dark-green md:hidden"
                />
              }
              aria-label="Open navigation menu"
            >
              <MenuIcon className="size-5" />
            </SheetTrigger>
            <SheetContent side="right" className="w-72">
              <SheetHeader>
                <SheetTitle className="text-brand-dark-green">
                  <span className="block">{pharmacy.name}</span>
                  <span className="block font-tamil text-sm font-medium text-brand-green">
                    {pharmacy.nameTamil}
                  </span>
                </SheetTitle>
              </SheetHeader>
              <nav
                aria-label="Mobile navigation"
                className="flex flex-col gap-1 px-4"
              >
                {links.map((link) => {
                  const active = isActive(pathname, link.href)
                  return (
                    <SheetClose
                      key={link.href}
                      nativeButton={false}
                      render={<Link href={link.href} />}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'rounded-md px-3 py-2.5 text-base font-medium transition-colors',
                        focusRing,
                        active
                          ? 'bg-brand-light-green text-brand-dark-green'
                          : 'text-foreground/80 hover:bg-brand-light-green hover:text-brand-dark-green',
                      )}
                    >
                      {link.label}
                    </SheetClose>
                  )
                })}
              </nav>
              <div className="mt-auto space-y-3 border-t p-4">
                <SheetClose
                  nativeButton={false}
                  render={<Link href="/book" />}
                  className={buttonVariants({ className: 'h-10 w-full' })}
                >
                  Book Appointment
                </SheetClose>
                <a
                  href={pharmacy.phoneHref}
                  className={cn(
                    'flex items-center justify-center gap-2 rounded-md py-2 text-sm font-medium text-brand-dark-green',
                    focusRing,
                  )}
                >
                  <Phone className="size-4" aria-hidden="true" />
                  {pharmacy.phoneDisplay}
                </a>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
