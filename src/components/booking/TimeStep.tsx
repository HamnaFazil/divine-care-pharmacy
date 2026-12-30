'use client'

import { useEffect, useState } from 'react'
import { AlertCircle, RefreshCw } from 'lucide-react'
import { getSlotsAction } from '@/app/(public)/book/actions'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import type { DaySlot } from '@/lib/slots'
import { cn } from '@/lib/utils'
import { formatDateDisplay, formatTimeLabel } from './format'

type TimeStepProps = {
  serviceId: string
  date: string
  selectedTime: string | null
  refreshToken: number
  notice: string | null
  onSelect: (time: string) => void
  onBack: () => void
  onNext: () => void
}

type SlotsState = {
  key: string
  slots: DaySlot[]
  error: string | null
}

export function TimeStep({
  serviceId,
  date,
  selectedTime,
  refreshToken,
  notice,
  onSelect,
  onBack,
  onNext,
}: TimeStepProps) {
  const [retryCount, setRetryCount] = useState(0)
  const [state, setState] = useState<SlotsState | null>(null)

  const requestKey = `${serviceId}|${date}|${refreshToken}|${retryCount}`

  useEffect(() => {
    let cancelled = false
    const key = `${serviceId}|${date}|${refreshToken}|${retryCount}`

    getSlotsAction(serviceId, date)
      .then((result) => {
        if (cancelled) return
        if (result.ok) {
          setState({ key, slots: result.slots, error: null })
        } else {
          setState({ key, slots: [], error: result.error })
        }
      })
      .catch(() => {
        if (cancelled) return
        setState({
          key,
          slots: [],
          error: 'Could not load times. Please try again.',
        })
      })

    return () => {
      cancelled = true
    }
  }, [serviceId, date, refreshToken, retryCount])

  const loading = state?.key !== requestKey
  const slots = loading || !state ? [] : state.slots
  const error = loading || !state ? null : state.error
  const hasAvailable = slots.some((slot) => slot.available)
  const chosenIsAvailable = slots.some(
    (slot) => slot.time === selectedTime && slot.available,
  )

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-xl font-semibold text-brand-dark-green">
          Choose a time
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Available times for {formatDateDisplay(date)}. Times shown in
          Colombo time.
        </p>
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200"
        >
          <AlertCircle
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <span>{notice}</span>
        </div>
      )}

      {loading && (
        <div
          className="grid grid-cols-2 gap-2 sm:grid-cols-4"
          aria-label="Loading available times"
          role="status"
        >
          {Array.from({ length: 8 }).map((_, index) => (
            <Skeleton key={index} className="h-11 rounded-lg" />
          ))}
        </div>
      )}

      {!loading && error && (
        <div
          role="alert"
          className="rounded-xl bg-red-50 px-4 py-4 text-sm text-red-700 ring-1 ring-red-200"
        >
          <p className="flex items-start gap-2.5">
            <AlertCircle
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            {error}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setRetryCount((count) => count + 1)}
            className="mt-3 h-9 border-red-200 bg-white text-red-700 hover:bg-red-50"
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Try again
          </Button>
        </div>
      )}

      {!loading && !error && slots.length === 0 && (
        <div className="rounded-xl border border-dashed border-brand-green/30 bg-white px-4 py-8 text-center text-sm text-muted-foreground">
          <p className="font-medium text-brand-dark-green">
            No times left on this day. Please choose another date.
          </p>
        </div>
      )}

      {!loading && !error && slots.length > 0 && (
        <>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {slots.map((slot) => {
              const selected = slot.available && slot.time === selectedTime
              return (
                <button
                  key={slot.time}
                  type="button"
                  disabled={!slot.available}
                  aria-pressed={selected}
                  aria-label={
                    slot.available
                      ? formatTimeLabel(slot.time)
                      : `${formatTimeLabel(slot.time)} (booked)`
                  }
                  onClick={() => onSelect(slot.time)}
                  className={cn(
                    'h-11 rounded-lg border text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                    selected &&
                      'border-primary bg-primary text-primary-foreground',
                    slot.available &&
                      !selected &&
                      'border-brand-green/20 bg-white text-brand-dark-green hover:border-brand-green/50 hover:bg-brand-light-green',
                    !slot.available &&
                      'cursor-not-allowed border-transparent bg-muted/70 text-muted-foreground line-through opacity-70',
                  )}
                >
                  {formatTimeLabel(slot.time)}
                </button>
              )
            })}
          </div>

          {!hasAvailable && (
            <p className="text-sm text-amber-800">
              All times on this day are booked. Please choose another date.
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            Times with a line through them are already booked.
          </p>
        </>
      )}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        <Button
          type="button"
          variant="outline"
          onClick={onBack}
          className="h-11 border-brand-green/30 px-6 text-base text-brand-dark-green hover:bg-brand-light-green"
        >
          Back
        </Button>
        <Button
          type="button"
          onClick={onNext}
          disabled={loading || !chosenIsAvailable}
          className="h-11 px-6 text-base"
        >
          Next: Your details
        </Button>
      </div>
    </div>
  )
}
