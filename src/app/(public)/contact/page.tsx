import type { Metadata } from 'next'
import Link from 'next/link'
import { CalendarCheck, Clock, MapPin, Phone, Stethoscope } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { pharmacy } from '@/lib/pharmacy-info'
import { cn } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Contact | Divine Care Pharmacy',
  description:
    'Call or visit Divine Care Pharmacy at St. Theresa Street, Pesalai, Mannar. See opening hours and book an appointment online.',
}

const hoursRows = [
  { days: 'Monday – Saturday', hours: pharmacy.hours.monSat },
  { days: 'Sunday', hours: pharmacy.hours.sunday },
]

const focusRing =
  'focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50'

export default function ContactPage() {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="max-w-2xl space-y-3">
        <h1 className="font-heading text-3xl font-bold text-brand-dark-green sm:text-4xl">
          Contact Us
        </h1>
        <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
          Call us, visit the pharmacy, or book your appointment online.
        </p>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        <div className="space-y-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-brand-green/10 sm:p-8">
          <div className="space-y-2">
            <h2 className="font-heading text-xl font-semibold text-brand-dark-green">
              Call or visit
            </h2>
            <p className="text-sm text-muted-foreground">
              We are happy to help with medicines, tests and appointments.
            </p>
          </div>

          <a
            href={pharmacy.phoneHref}
            className={cn(
              buttonVariants({ className: 'h-12 w-full text-base sm:w-auto' }),
              focusRing,
            )}
          >
            <Phone className="size-5" aria-hidden="true" />
            Call {pharmacy.phoneDisplay}
          </a>

          <div className="flex items-start gap-3 rounded-xl bg-brand-light-green/60 p-4">
            <MapPin
              className="mt-0.5 size-5 shrink-0 text-brand-green"
              aria-hidden="true"
            />
            <address className="text-sm leading-relaxed text-brand-dark-green not-italic">
              <span className="block font-semibold">{pharmacy.name}</span>
              <span className="block">{pharmacy.address[0]}</span>
              <span className="block">{pharmacy.address[1]}</span>
            </address>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href="/book"
              className={cn(
                buttonVariants({
                  variant: 'outline',
                  className:
                    'h-11 border-brand-green/30 bg-white px-5 text-brand-dark-green hover:bg-brand-light-green',
                }),
                focusRing,
              )}
            >
              <CalendarCheck className="size-4" aria-hidden="true" />
              Book Online
            </Link>
            <a
              href={pharmacy.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                buttonVariants({
                  variant: 'outline',
                  className:
                    'h-11 border-brand-green/30 bg-white px-5 text-brand-dark-green hover:bg-brand-light-green',
                }),
                focusRing,
              )}
            >
              <MapPin className="size-4" aria-hidden="true" />
              Open in Google Maps
            </a>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-brand-green/10 sm:p-8">
            <h2 className="flex items-center gap-2 font-heading text-xl font-semibold text-brand-dark-green">
              <Clock className="size-5 text-brand-green" aria-hidden="true" />
              Opening hours
            </h2>
            <div className="mt-4 overflow-hidden rounded-xl ring-1 ring-brand-green/15">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">
                  Divine Care Pharmacy opening hours
                </caption>
                <thead className="bg-brand-light-green text-brand-dark-green">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      Day
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      Hours
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-green/10 bg-white">
                  {hoursRows.map((row) => (
                    <tr key={row.days}>
                      <th
                        scope="row"
                        className="px-4 py-3 font-medium text-foreground"
                      >
                        {row.days}
                      </th>
                      <td className="px-4 py-3 text-foreground/80">
                        {row.hours}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-brand-green/10 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-heading text-xl font-semibold text-brand-dark-green">
                <Stethoscope
                  className="size-5 text-brand-green"
                  aria-hidden="true"
                />
                Doctor visiting hours
              </h2>
              {!pharmacy.doctorHoursConfirmed && (
                <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 ring-1 ring-amber-200">
                  Pending confirmation
                </span>
              )}
            </div>
            <p className="mt-4 text-sm text-foreground/80">
              <span className="block font-medium text-foreground">
                {pharmacy.doctorName}
              </span>
              <span className="mt-0.5 block">
                Evening hours: {pharmacy.doctorHours}
              </span>
            </p>
            {!pharmacy.doctorHoursConfirmed && (
              <p className="mt-3 text-sm text-muted-foreground">
                These hours are pending confirmation from the pharmacy. Please
                call {pharmacy.phoneDisplay} to confirm before you visit.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
