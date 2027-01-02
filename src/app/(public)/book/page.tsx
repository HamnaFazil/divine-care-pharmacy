import type { Metadata } from 'next'
import { Suspense } from 'react'
import { BookingFlow } from '@/components/booking/BookingFlow'
import { getServices } from '@/lib/services'

export const metadata: Metadata = {
  title: 'Book an Appointment | Divine Care Pharmacy',
  description:
    'Book doctor channeling, blood testing and health checks online at Divine Care Pharmacy, Pesalai.',
}

function BookingSkeleton() {
  return (
    <div className="space-y-6" aria-label="Loading booking form" role="status">
      <div className="grid grid-cols-5 gap-2">
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className="mx-auto size-9 animate-pulse rounded-full bg-muted"
          />
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-2xl bg-white ring-1 ring-brand-green/10" />
    </div>
  )
}

async function BookingLoader() {
  const services = await getServices()
  return <BookingFlow services={services} />
}

export default function BookPage() {
  return (
    <section className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="mb-8 max-w-2xl space-y-3">
        <h1 className="font-heading text-3xl font-bold text-brand-dark-green sm:text-4xl">
          Book an Appointment
        </h1>
        <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
          Choose a service, a date and a time. It takes less than a minute.
        </p>
      </div>

      <Suspense fallback={<BookingSkeleton />}>
        <BookingLoader />
      </Suspense>
    </section>
  )
}
