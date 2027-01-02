'use client'

import { AlertCircle, CalendarCheck, Loader2, Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { BookingSummary } from './BookingSummary'
import type { CustomerDetails } from './DetailsStep'

type ConfirmStepProps = {
  serviceId: string
  serviceName: string
  date: string
  time: string
  details: CustomerDetails
  formAction: (formData: FormData) => void
  isPending: boolean
  errorMessage: string | null
  onBack: () => void
}

export function ConfirmStep({
  serviceId,
  serviceName,
  date,
  time,
  details,
  formAction,
  isPending,
  errorMessage,
  onBack,
}: ConfirmStepProps) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-xl font-semibold text-brand-dark-green">
          Confirm your appointment
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Check your booking and details before you submit.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_260px] md:items-start">
        <div className="space-y-4">
          <BookingSummary
            serviceName={serviceName}
            date={date}
            time={time}
            title="Appointment"
          />

          <div className="rounded-xl bg-white p-5 ring-1 ring-brand-green/10">
            <h3 className="font-heading text-base font-semibold text-brand-dark-green">
              Your details
            </h3>
            <dl className="mt-3 space-y-2.5 text-sm">
              <div>
                <dt className="text-xs font-medium text-muted-foreground uppercase">
                  Full name
                </dt>
                <dd className="mt-0.5 text-foreground">{details.name}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted-foreground uppercase">
                  Phone
                </dt>
                <dd className="mt-0.5 text-foreground">{details.phone}</dd>
              </div>
              {details.email.trim() && (
                <div>
                  <dt className="text-xs font-medium text-muted-foreground uppercase">
                    Email
                  </dt>
                  <dd className="mt-0.5 break-all text-foreground">
                    {details.email}
                  </dd>
                </div>
              )}
              {details.notes.trim() && (
                <div>
                  <dt className="text-xs font-medium text-muted-foreground uppercase">
                    Notes
                  </dt>
                  <dd className="mt-0.5 break-words whitespace-pre-line text-foreground">
                    {details.notes}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </div>

        <div className="space-y-4 md:order-last">
          <p className="flex items-start gap-2 text-xs text-muted-foreground">
            <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            We only use your details to manage your appointment.
          </p>

          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200"
            >
              <AlertCircle
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <span>{errorMessage}</span>
            </div>
          )}

          <form action={formAction} className="space-y-3">
            <input type="hidden" name="serviceId" value={serviceId} />
            <input type="hidden" name="date" value={date} />
            <input type="hidden" name="time" value={time} />
            <input type="hidden" name="name" value={details.name} />
            <input type="hidden" name="phone" value={details.phone} />
            <input type="hidden" name="email" value={details.email} />
            <input type="hidden" name="notes" value={details.notes} />
            <input type="hidden" name="website" value={details.website} />

            <Button
              type="submit"
              disabled={isPending}
              className="h-12 w-full text-base"
            >
              {isPending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <CalendarCheck className="size-4" aria-hidden="true" />
              )}
              {isPending ? 'Booking...' : 'Book Appointment'}
            </Button>
          </form>

          <Button
            type="button"
            variant="outline"
            onClick={onBack}
            disabled={isPending}
            className="h-11 w-full border-brand-green/30 text-base text-brand-dark-green hover:bg-brand-light-green"
          >
            Back
          </Button>
        </div>
      </div>
    </div>
  )
}
