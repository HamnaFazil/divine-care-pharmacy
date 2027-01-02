import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { Phone } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import {
  ServicesGrid,
  ServicesGridSkeleton,
} from '@/components/public/ServicesGrid'
import { pharmacy } from '@/lib/pharmacy-info'
import { cn } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Services | Divine Care Pharmacy',
  description:
    'Doctor channeling, blood testing, urine testing, blood pressure checking and blood sugar testing at Divine Care Pharmacy, Pesalai.',
}

export default function ServicesPage() {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="max-w-2xl space-y-3">
        <h1 className="font-heading text-3xl font-bold text-brand-dark-green sm:text-4xl">
          Our Services
        </h1>
        <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
          Health checks, tests and doctor channeling at our pharmacy in
          Pesalai. Choose a service and book a time online.
        </p>
      </div>

      <div className="mt-10">
        <Suspense fallback={<ServicesGridSkeleton />}>
          <ServicesGrid />
        </Suspense>
      </div>

      <div className="mt-10 flex flex-col gap-4 rounded-xl bg-brand-light-green/60 p-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-brand-dark-green">
          Also available: medicines, surgical items, food supplements and
          groceries. Need help choosing a service?
        </p>
        <a
          href={pharmacy.phoneHref}
          className={cn(
            buttonVariants({
              variant: 'outline',
              className:
                'h-10 w-fit shrink-0 border-brand-green/30 bg-white px-4 text-brand-dark-green hover:bg-brand-light-green',
            }),
            'focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
          )}
        >
          <Phone className="size-4" aria-hidden="true" />
          Call {pharmacy.phoneDisplay}
        </a>
      </div>

      <p className="mt-6 text-sm text-muted-foreground">
        Opening hours: Monday – Saturday {pharmacy.hours.monSat} · Sunday{' '}
        {pharmacy.hours.sunday}.{' '}
        <Link
          href="/contact"
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          Contact us
        </Link>{' '}
        for directions.
      </p>
    </section>
  )
}
