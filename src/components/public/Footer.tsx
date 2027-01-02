import Link from 'next/link'
import { Clock, MapPin, Phone, Plus } from 'lucide-react'
import { pharmacy } from '@/lib/pharmacy-info'

const focusRing =
  'focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-white/60'

export function Footer() {
  return (
    <footer className="bg-brand-dark-green text-white">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-3 lg:px-8">
        <div className="space-y-4">
          <div className="flex items-center gap-2.5">
            {/* Logo placeholder until the real logo is added to public/ */}
            <span
              aria-hidden="true"
              className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-green text-white"
            >
              <Plus className="size-5" strokeWidth={2.5} />
            </span>
            <p className="font-heading text-lg font-semibold">
              {pharmacy.name}
            </p>
          </div>
          {/* Tamil wordmark placeholder until the real wordmark is added */}
          <p className="w-fit rounded-md border border-dashed border-white/30 px-3 py-1.5 text-sm text-white/75">
            Tamil wordmark placeholder
          </p>
          <p className="max-w-xs text-sm leading-relaxed text-white/75">
            Medicines, health checks and doctor channeling for the Pesalai
            community.
          </p>
        </div>

        <div className="space-y-4">
          <h2 className="font-heading text-sm font-semibold tracking-wide text-white/90 uppercase">
            Contact
          </h2>
          <ul className="space-y-3 text-sm">
            <li>
              <a
                href={pharmacy.phoneHref}
                className={`inline-flex items-center gap-2.5 rounded-md font-medium text-white hover:underline ${focusRing}`}
              >
                <Phone className="size-4 shrink-0" aria-hidden="true" />
                {pharmacy.phoneDisplay}
              </a>
            </li>
            <li className="flex items-start gap-2.5 text-white/80">
              <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>
                {pharmacy.address[0]}
                <br />
                {pharmacy.address[1]}
              </span>
            </li>
          </ul>
          <nav aria-label="Footer navigation" className="flex gap-4 pt-1 text-sm">
            <Link
              href="/"
              className={`rounded-md text-white/80 hover:text-white hover:underline ${focusRing}`}
            >
              Home
            </Link>
            <Link
              href="/services"
              className={`rounded-md text-white/80 hover:text-white hover:underline ${focusRing}`}
            >
              Services
            </Link>
            <Link
              href="/contact"
              className={`rounded-md text-white/80 hover:text-white hover:underline ${focusRing}`}
            >
              Contact
            </Link>
          </nav>
        </div>

        <div className="space-y-4">
          <h2 className="font-heading text-sm font-semibold tracking-wide text-white/90 uppercase">
            Opening hours
          </h2>
          <ul className="space-y-3 text-sm">
            <li className="flex items-start gap-2.5 text-white/80">
              <Clock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>
                <span className="block font-medium text-white">
                  Monday – Saturday
                </span>
                {pharmacy.hours.monSat}
              </span>
            </li>
            <li className="flex items-start gap-2.5 text-white/80">
              <Clock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>
                <span className="block font-medium text-white">Sunday</span>
                {pharmacy.hours.sunday}
              </span>
            </li>
            <li className="text-white/75">
              Doctor channeling: {pharmacy.doctorHours}
              {!pharmacy.doctorHoursConfirmed && ' (to be confirmed)'}
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/15">
        <div className="mx-auto w-full max-w-6xl px-4 py-4 text-xs text-white/65 sm:px-6 lg:px-8">
          {pharmacy.name} · Pesalai, Mannar, Sri Lanka
        </div>
      </div>
    </footer>
  )
}
