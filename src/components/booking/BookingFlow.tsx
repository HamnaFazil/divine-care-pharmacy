'use client'

import { useActionState, useMemo, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { CalendarX, Phone } from 'lucide-react'
import {
  createAppointmentAction,
  validateDetailsAction,
  type BookingFormState,
} from '@/app/(public)/book/actions'
import { buttonVariants } from '@/components/ui/button'
import { pharmacy } from '@/lib/pharmacy-info'
import type { Service } from '@/lib/services'
import { cn } from '@/lib/utils'
import { Stepper, type BookingStep } from './Stepper'
import { ServiceStep } from './ServiceStep'
import { DateStep } from './DateStep'
import { TimeStep } from './TimeStep'
import { DetailsStep, type CustomerDetails } from './DetailsStep'
import { ConfirmStep } from './ConfirmStep'

const initialFormState: BookingFormState = { status: 'idle' }

const emptyDetails: CustomerDetails = {
  name: '',
  phone: '',
  email: '',
  notes: '',
  website: '',
}

const detailFieldKeys = ['name', 'phone', 'email', 'notes', 'website'] as const

function pickDetailErrors(fieldErrors?: Record<string, string[]>) {
  const picked: Record<string, string[]> = {}
  if (!fieldErrors) return picked
  for (const key of detailFieldKeys) {
    if (fieldErrors[key]?.length) picked[key] = fieldErrors[key]
  }
  return picked
}

const focusRing =
  'focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50'

export function BookingFlow({ services }: { services: Service[] }) {
  const searchParams = useSearchParams()
  const requestedSlug = searchParams.get('service')

  const initialService = useMemo(
    () =>
      requestedSlug
        ? (services.find((service) => service.slug === requestedSlug) ?? null)
        : null,
    [requestedSlug, services],
  )

  const [step, setStep] = useState<BookingStep>(initialService ? 2 : 1)
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(
    initialService?.id ?? null,
  )
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [selectedTime, setSelectedTime] = useState<string | null>(null)
  const [details, setDetails] = useState<CustomerDetails>(emptyDetails)
  const [detailErrors, setDetailErrors] = useState<Record<string, string[]>>(
    {},
  )
  const [detailsError, setDetailsError] = useState<string | null>(null)
  const [validating, setValidating] = useState(false)
  const [refreshToken, setRefreshToken] = useState(0)
  const [timeNotice, setTimeNotice] = useState<string | null>(null)
  const [confirmError, setConfirmError] = useState<string | null>(null)

  const [formState, formAction, isPending] = useActionState(
    createAppointmentAction,
    initialFormState,
  )
  const [handledFormState, setHandledFormState] =
    useState<BookingFormState | null>(null)

  const selectedService =
    services.find((service) => service.id === selectedServiceId) ?? null

  // React to the result of the final booking action. Adjusting state during
  // render avoids an extra effect render. The guard runs it once per result.
  if (formState.status === 'error' && formState !== handledFormState) {
    setHandledFormState(formState)

    if (formState.slotUnavailable) {
      setStep(3)
      setSelectedTime(null)
      setRefreshToken((count) => count + 1)
      setTimeNotice(
        formState.message ??
          'That time was just booked. Please choose another.',
      )
      setConfirmError(null)
    } else {
      const fieldErrors = pickDetailErrors(formState.fieldErrors)
      if (Object.keys(fieldErrors).length > 0) {
        setDetailErrors(fieldErrors)
        setDetailsError(
          formState.message ?? 'Please check your details and try again.',
        )
        setConfirmError(null)
        setStep(4)
      } else {
        setConfirmError(
          formState.message ??
            'Could not save your appointment. Please try again.',
        )
      }
    }
  }

  if (services.length === 0) {
    return (
      <div className="rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-brand-green/10">
        <span
          aria-hidden="true"
          className="mx-auto flex size-14 items-center justify-center rounded-full bg-brand-light-green text-brand-green"
        >
          <CalendarX className="size-7" />
        </span>
        <h2 className="mt-4 font-heading text-xl font-semibold text-brand-dark-green">
          Online booking is not available right now
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          We could not load the service list. Please call the pharmacy and we
          will help you book an appointment.
        </p>
        <a
          href={pharmacy.phoneHref}
          className={cn(
            buttonVariants({ className: 'mt-5 h-11 px-5 text-base' }),
            focusRing,
          )}
        >
          <Phone className="size-4" aria-hidden="true" />
          Call {pharmacy.phoneDisplay}
        </a>
        <p className="mt-4 text-sm">
          <Link
            href="/"
            className={cn(
              'rounded-md font-medium text-primary underline-offset-4 hover:underline',
              focusRing,
            )}
          >
            Back to Home
          </Link>
        </p>
      </div>
    )
  }

  const handleSelectService = (serviceId: string) => {
    if (serviceId !== selectedServiceId) {
      setSelectedDate(null)
      setSelectedTime(null)
      setRefreshToken(0)
      setTimeNotice(null)
    }
    setSelectedServiceId(serviceId)
  }

  const handleSelectDate = (date: string) => {
    setSelectedDate(date)
    setSelectedTime(null)
    setTimeNotice(null)
  }

  const handleChangeDetail = (field: keyof CustomerDetails, value: string) => {
    setDetails((current) => ({ ...current, [field]: value }))
  }

  const handleNextFromDetails = async () => {
    if (!selectedService || !selectedDate || !selectedTime) return

    setValidating(true)
    setDetailsError(null)
    setConfirmError(null)

    try {
      const result = await validateDetailsAction({
        serviceId: selectedService.id,
        date: selectedDate,
        time: selectedTime,
        ...details,
      })

      if (result.ok) {
        setDetailErrors({})
        setStep(5)
        return
      }

      const fieldErrors = result.fieldErrors ?? {}

      if (fieldErrors.serviceId?.length) {
        setStep(1)
        return
      }
      if (fieldErrors.date?.length) {
        setStep(2)
        return
      }
      if (fieldErrors.time?.length) {
        setSelectedTime(null)
        setRefreshToken((count) => count + 1)
        setStep(3)
        return
      }

      setDetailErrors(pickDetailErrors(fieldErrors))
      setDetailsError(
        result.error ?? 'Please check the highlighted fields and try again.',
      )
    } catch {
      setDetailsError('Could not check your details. Please try again.')
    } finally {
      setValidating(false)
    }
  }

  return (
    <div className="space-y-6">
      <Stepper current={step} />

      <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-brand-green/10 sm:p-6 lg:p-8">
        {step === 1 && (
          <ServiceStep
            services={services}
            selectedServiceId={selectedServiceId}
            onSelect={handleSelectService}
            onNext={() => setStep(2)}
          />
        )}

        {step === 2 && selectedService && (
          <DateStep
            service={selectedService}
            date={selectedDate}
            onSelect={handleSelectDate}
            onBack={() => setStep(1)}
            onNext={() => setStep(3)}
          />
        )}

        {step === 3 && selectedService && selectedDate && (
          <TimeStep
            serviceId={selectedService.id}
            date={selectedDate}
            selectedTime={selectedTime}
            refreshToken={refreshToken}
            notice={timeNotice}
            onSelect={(time) => {
              setSelectedTime(time)
              setTimeNotice(null)
            }}
            onBack={() => setStep(2)}
            onNext={() => setStep(4)}
          />
        )}

        {step === 4 && selectedService && selectedDate && selectedTime && (
          <DetailsStep
            service={selectedService}
            date={selectedDate}
            time={selectedTime}
            details={details}
            errors={detailErrors}
            formError={detailsError}
            submitting={validating}
            onChange={handleChangeDetail}
            onBack={() => {
              setDetailsError(null)
              setStep(3)
            }}
            onNext={handleNextFromDetails}
          />
        )}

        {step === 5 && selectedService && selectedDate && selectedTime && (
          <ConfirmStep
            serviceId={selectedService.id}
            serviceName={selectedService.name}
            date={selectedDate}
            time={selectedTime}
            details={details}
            formAction={formAction}
            isPending={isPending}
            errorMessage={confirmError}
            onBack={() => {
              setConfirmError(null)
              setStep(4)
            }}
          />
        )}
      </div>

      <p className="text-center text-xs text-muted-foreground">
        Need help?{' '}
        <a
          href={pharmacy.phoneHref}
          className={cn(
            'rounded-md font-medium text-brand-dark-green underline underline-offset-4',
            focusRing,
          )}
        >
          Call {pharmacy.phoneDisplay}
        </a>
      </p>
    </div>
  )
}
