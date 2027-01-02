import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { Suspense } from 'react'
import {
  ArrowRight,
  CalendarCheck,
  Clock,
  Phone,
  Pill,
  Plus,
} from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import {
  ServicesGrid,
  ServicesGridSkeleton,
} from '@/components/public/ServicesGrid'
import { pharmacy } from '@/lib/pharmacy-info'
import { cn } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Divine Care Pharmacy | Pesalai, Mannar',
  description:
    'Divine Care Pharmacy in Pesalai, Mannar. Medicines, health checks and online appointment booking for doctor channeling and tests.',
}

const focusRing =
  'focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50'

export default function Home() {
  return (
    <>
      <section className="bg-gradient-to-b from-brand-light-green to-background">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-2 lg:gap-14 lg:px-8 lg:py-20">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <Image
                src="/logo.png"
                alt="Divine Care Pharmacy logo"
                width={56}
                height={56}
                className="size-12 shrink-0 rounded-xl object-contain sm:size-14"
                priority
              />
              <div className="flex flex-col leading-tight">
                <span className="font-heading text-lg font-bold text-brand-dark-green sm:text-xl">
                  {pharmacy.name}
                </span>
                <span className="font-tamil text-sm font-medium text-brand-green sm:text-base">
                  {pharmacy.nameTamil}
                </span>
              </div>
            </div>
            <h1 className="font-heading text-3xl leading-tight font-bold text-brand-dark-green sm:text-4xl lg:text-5xl">
              Care you can trust, close to home
            </h1>
            <p className="max-w-lg text-base leading-relaxed text-foreground/75 sm:text-lg">
              Divine Care Pharmacy brings medicines, health checks and doctor
              channeling to your family in Pesalai, Mannar.
            </p>

            <div className="inline-flex items-start gap-2.5 rounded-xl bg-white px-4 py-3 text-sm text-brand-dark-green shadow-sm ring-1 ring-brand-green/10">
              <Clock
                className="mt-0.5 size-4 shrink-0 text-brand-green"
                aria-hidden="true"
              />
              <span>
                <span className="block font-medium">
                  Open Mon – Sat: {pharmacy.hours.monSat}
                </span>
                <span className="block text-foreground/70">
                  Sunday: {pharmacy.hours.sunday}
                </span>
              </span>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                href="/book"
                className={cn(
                  buttonVariants({ className: 'h-11 px-5 text-base' }),
                  focusRing,
                )}
              >
                <CalendarCheck className="size-4" aria-hidden="true" />
                Book Appointment
              </Link>
              <a
                href={pharmacy.phoneHref}
                className={cn(
                  buttonVariants({
                    variant: 'outline',
                    className:
                      'h-11 border-brand-green/30 bg-white px-5 text-base text-brand-dark-green hover:bg-brand-light-green',
                  }),
                  focusRing,
                )}
              >
                <Phone className="size-4" aria-hidden="true" />
                Call {pharmacy.phoneDisplay}
              </a>
            </div>
          </div>

          {/* Pharmacy photo placeholder until the pharmacy shares a photo */}
          <div
            role="img"
            aria-label="Divine Care Pharmacy photo placeholder"
            className="flex aspect-[4/3] w-full items-center justify-center rounded-2xl border border-brand-green/15 bg-white shadow-sm"
          >
            <div className="flex flex-col items-center gap-3 px-6 text-center">
              <span
                aria-hidden="true"
                className="flex size-20 items-center justify-center rounded-full bg-brand-light-green text-brand-green"
              >
                <Plus className="size-10" strokeWidth={2} />
              </span>
              <p className="font-heading font-semibold text-brand-dark-green">
                Pharmacy photo
              </p>
              <p className="text-sm text-muted-foreground">
                Photo coming soon
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <h2 className="font-heading text-2xl font-bold text-brand-dark-green sm:text-3xl">
              Our services
            </h2>
            <p className="max-w-xl text-sm text-muted-foreground sm:text-base">
              Book doctor channeling and quick health checks online in a few
              steps.
            </p>
          </div>
          <Link
            href="/services"
            className={cn(
              'inline-flex w-fit items-center gap-1.5 rounded-md text-sm font-medium text-primary hover:underline',
              focusRing,
            )}
          >
            View all services
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        <Suspense fallback={<ServicesGridSkeleton />}>
          <ServicesGrid />
        </Suspense>

        <p className="mt-8 flex items-start gap-2.5 rounded-xl bg-brand-light-green/60 px-4 py-3 text-sm text-brand-dark-green">
          <Pill className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>
            Also available: medicines, surgical items, food supplements and
            groceries.
          </span>
        </p>
      </section>
    </>
  )
}
