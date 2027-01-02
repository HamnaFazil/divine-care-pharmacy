import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { AlertCircle, CheckCircle2, Phone } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { formatDateDisplay, formatTimeLabel } from '@/components/booking/format'
import {
  getBookingConfirmation,
  type BookingConfirmation,
  type BookingStatus,
} from '@/lib/booking'
import { pharmacy } from '@/lib/pharmacy-info'
import { cn } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Booking Confirmation | Divine Care Pharmacy',
  description: 'Your Divine Care Pharmacy appointment request.',
  referrer: 'no-referrer',
}

const REFERENCE_PATTERN = /^DC-\d{4,}$/

const statusStyles: Record<BookingStatus, string> = {
  pending: 'bg-amber-50 text-amber-800 ring-amber-200',
  confirmed: 'bg-green-50 text-green-800 ring-green-200',
  completed: 'bg-gray-100 text-gray-700 ring-gray-200',
  cancelled: 'bg-red-50 text-red-700 ring-red-200',
}

const statusLabels: Record<BookingStatus, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

const focusRing =
  'focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50'

type DonePageProps = {
  searchParams: Promise<{ ref?: string | string[]; token?: string | string[] }>
}

function CallButton() {
  return (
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
  )
}

function HomeButton() {
  return (
    <Link
      href="/"
      className={cn(
        buttonVariants({ className: 'h-11 px-5 text-base' }),
        focusRing,
      )}
    >
      Back to Home
    </Link>
  )
}

function ProblemCard({
  title,
  message,
  reference,
}: {
  title: string
  message: string
  reference?: string
}) {
  return (
    <div className="rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-brand-green/10 sm:p-8">
      <span
        aria-hidden="true"
        className="mx-auto flex size-14 items-center justify-center rounded-full bg-amber-50 text-amber-700"
      >
        <AlertCircle className="size-7" />
      </span>
      <h1 className="mt-4 font-heading text-2xl font-bold text-brand-dark-green">
        {title}
      </h1>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
        {message}
      </p>
      {reference && (
        <p className="mt-3 text-sm text-foreground">
          Reference: <span className="font-semibold">{reference}</span>
        </p>
      )}
      <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
        <HomeButton />
        <CallButton />
      </div>
    </div>
  )
}

function ConfirmationCard({ booking }: { booking: BookingConfirmation }) {
  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-brand-green/10 sm:p-8">
      <div className="flex flex-col items-center text-center">
        <span
          aria-hidden="true"
          className="flex size-14 items-center justify-center rounded-full bg-brand-light-green text-brand-green"
        >
          <CheckCircle2 className="size-7" />
        </span>
        <h1 className="mt-4 font-heading text-2xl font-bold text-brand-dark-green sm:text-3xl">
          Appointment Request Received
        </h1>
        <p className="mt-2 max-w-md text-sm text-muted-foreground sm:text-base">
          Your appointment request has been received. We will confirm by phone.
        </p>
      </div>

      <dl className="mt-8 divide-y divide-brand-green/10 overflow-hidden rounded-xl ring-1 ring-brand-green/10">
        <div className="flex items-center justify-between gap-4 bg-brand-light-green/40 px-4 py-3">
          <dt className="text-sm text-muted-foreground">Reference</dt>
          <dd className="font-mono text-base font-semibold text-brand-dark-green">
            {booking.reference}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4 px-4 py-3">
          <dt className="text-sm text-muted-foreground">Service</dt>
          <dd className="text-right text-sm font-medium text-foreground">
            {booking.serviceName}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4 px-4 py-3">
          <dt className="text-sm text-muted-foreground">Date</dt>
          <dd className="text-sm font-medium text-foreground">
            {formatDateDisplay(booking.date)}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4 px-4 py-3">
          <dt className="text-sm text-muted-foreground">Time</dt>
          <dd className="text-sm font-medium text-foreground">
            {formatTimeLabel(booking.time)}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4 px-4 py-3">
          <dt className="text-sm text-muted-foreground">Status</dt>
          <dd>
            <span
              className={cn(
                'inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1',
                statusStyles[booking.status],
              )}
            >
              {statusLabels[booking.status]}
            </span>
          </dd>
        </div>
      </dl>

      <p className="mt-5 text-center text-xs text-muted-foreground">
        Please keep your reference number. You can call the pharmacy to change
        or cancel your appointment.
      </p>

      <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
        <HomeButton />
        <CallButton />
      </div>
    </div>
  )
}

async function ConfirmationContent({ searchParams }: DonePageProps) {
  const params = await searchParams
  const rawRef = Array.isArray(params.ref) ? params.ref[0] : params.ref
  const reference = typeof rawRef === 'string' ? rawRef.trim() : ''
  const rawToken = Array.isArray(params.token) ? params.token[0] : params.token
  const token = typeof rawToken === 'string' ? rawToken.trim() : ''

  if (!reference) {
    return (
      <ProblemCard
        title="No booking reference"
        message="This page needs a booking reference. If you just booked an appointment, please check the link or call the pharmacy for help."
      />
    )
  }

  if (!REFERENCE_PATTERN.test(reference.toUpperCase())) {
    return (
      <ProblemCard
        title="Booking not found"
        message="This booking reference is not valid. Please check the link from your booking and try again, or call the pharmacy for help."
      />
    )
  }

  let booking: BookingConfirmation | null = null
  let loadFailed = false

  try {
    booking = await getBookingConfirmation(reference, token)
  } catch {
    loadFailed = true
  }

  if (loadFailed) {
    return (
      <ProblemCard
        title="Could not load booking"
        message="We could not load this booking right now. Please try again in a moment, or call the pharmacy and we will check it for you."
        reference={reference.toUpperCase()}
      />
    )
  }

  if (!booking) {
    return (
      <ProblemCard
        title="Booking not found"
        message="We could not find this booking, or booking records are not available right now. Please call the pharmacy and we will check it for you."
        reference={reference.toUpperCase()}
      />
    )
  }

  return <ConfirmationCard booking={booking} />
}

function DoneSkeleton() {
  return (
    <div
      className="h-96 animate-pulse rounded-2xl bg-white ring-1 ring-brand-green/10"
      role="status"
      aria-label="Loading booking confirmation"
    />
  )
}

export default function BookingDonePage({ searchParams }: DonePageProps) {
  return (
    <section className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <Suspense fallback={<DoneSkeleton />}>
        <ConfirmationContent searchParams={searchParams} />
      </Suspense>
    </section>
  )
}
