'use client'

import { AlertCircle, Loader2, Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { Service } from '@/lib/services'
import { BookingSummary } from './BookingSummary'

export type CustomerDetails = {
  name: string
  phone: string
  email: string
  notes: string
  website: string
}

type DetailsStepProps = {
  service: Service
  date: string
  time: string
  details: CustomerDetails
  errors: Record<string, string[]>
  formError: string | null
  submitting: boolean
  onChange: (field: keyof CustomerDetails, value: string) => void
  onBack: () => void
  onNext: () => void
}

function FieldError({
  id,
  messages,
}: {
  id: string
  messages?: string[]
}) {
  if (!messages || messages.length === 0) return null
  return (
    <p id={id} className="text-sm text-destructive">
      {messages[0]}
    </p>
  )
}

export function DetailsStep({
  service,
  date,
  time,
  details,
  errors,
  formError,
  submitting,
  onChange,
  onBack,
  onNext,
}: DetailsStepProps) {
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        onNext()
      }}
      className="grid gap-6 md:grid-cols-[minmax(0,1fr)_260px] md:items-start"
    >
      <div className="space-y-5 md:order-last">
        <div>
          <h2 className="font-heading text-xl font-semibold text-brand-dark-green">
            Your details
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Tell us how to reach you about this appointment.
          </p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="booking-name">
            Full name <span className="text-destructive">*</span>
          </Label>
          <Input
            id="booking-name"
            name="name"
            value={details.name}
            onChange={(event) => onChange('name', event.target.value)}
            autoComplete="name"
            placeholder="e.g. Suwetha Kumar"
            className="h-11 text-base md:text-base"
            aria-invalid={errors.name?.length ? true : undefined}
            aria-describedby={
              errors.name?.length ? 'booking-name-error' : undefined
            }
            disabled={submitting}
          />
          <FieldError id="booking-name-error" messages={errors.name} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="booking-phone">
            Phone number <span className="text-destructive">*</span>
          </Label>
          <Input
            id="booking-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            value={details.phone}
            onChange={(event) => onChange('phone', event.target.value)}
            autoComplete="tel"
            placeholder="e.g. 077 325 4201"
            className="h-11 text-base md:text-base"
            aria-invalid={errors.phone?.length ? true : undefined}
            aria-describedby={
              errors.phone?.length
                ? 'booking-phone-error'
                : 'booking-phone-hint'
            }
            disabled={submitting}
          />
          <p id="booking-phone-hint" className="text-xs text-muted-foreground">
            A Sri Lankan mobile or landline number. We confirm bookings by
            phone.
          </p>
          <FieldError id="booking-phone-error" messages={errors.phone} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="booking-email">
            Email <span className="text-muted-foreground">(optional)</span>
          </Label>
          <Input
            id="booking-email"
            name="email"
            type="email"
            inputMode="email"
            value={details.email}
            onChange={(event) => onChange('email', event.target.value)}
            autoComplete="email"
            placeholder="e.g. name@example.com"
            className="h-11 text-base md:text-base"
            aria-invalid={errors.email?.length ? true : undefined}
            aria-describedby={
              errors.email?.length ? 'booking-email-error' : undefined
            }
            disabled={submitting}
          />
          <FieldError id="booking-email-error" messages={errors.email} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="booking-notes">
            Notes <span className="text-muted-foreground">(optional)</span>
          </Label>
          <Textarea
            id="booking-notes"
            name="notes"
            value={details.notes}
            onChange={(event) => onChange('notes', event.target.value)}
            placeholder="e.g. Prefer a morning visit"
            rows={3}
            maxLength={300}
            className="text-base md:text-base"
            aria-invalid={errors.notes?.length ? true : undefined}
            aria-describedby={
              errors.notes?.length ? 'booking-notes-error' : 'booking-notes-hint'
            }
            disabled={submitting}
          />
          <p id="booking-notes-hint" className="text-xs text-muted-foreground">
            Please do not enter medical details.
          </p>
          <FieldError id="booking-notes-error" messages={errors.notes} />
        </div>

        {/* Honeypot. Real visitors never see or fill this field. */}
        <div className="sr-only" aria-hidden="true">
          <label htmlFor="booking-website">Website</label>
          <input
            id="booking-website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={details.website}
            onChange={(event) => onChange('website', event.target.value)}
          />
        </div>
        {errors.website?.length ? (
          <p className="text-sm text-destructive">
            Could not create your appointment. Please try again.
          </p>
        ) : null}

        <p className="flex items-start gap-2 text-xs text-muted-foreground">
          <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          We only use your details to manage your appointment.
        </p>

        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200"
          >
            <AlertCircle
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>{formError}</span>
          </div>
        )}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={onBack}
            disabled={submitting}
            className="h-11 border-brand-green/30 px-6 text-base text-brand-dark-green hover:bg-brand-light-green"
          >
            Back
          </Button>
          <Button
            type="submit"
            disabled={submitting}
            className="h-11 px-6 text-base"
          >
            {submitting && (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            )}
            {submitting ? 'Checking details...' : 'Next: Review booking'}
          </Button>
        </div>
      </div>

      <BookingSummary
        serviceName={service.name}
        date={date}
        time={time}
        className="md:order-first"
      />
    </form>
  )
}
