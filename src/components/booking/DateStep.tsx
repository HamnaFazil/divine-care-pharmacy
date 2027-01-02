'use client'

import { CalendarDays, Clock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { currentColomboDate, latestBookableDate } from '@/lib/colombo-date'
import type { Service } from '@/lib/services'
import {
  formatDateDisplay,
  formatTimeLabel,
  parseDateString,
  toDateString,
} from './format'

type DateStepProps = {
  service: Service
  date: string | null
  onSelect: (date: string) => void
  onBack: () => void
  onNext: () => void
}

function openingHoursFor(service: Service, date: string) {
  const [year, month, day] = date.split('-').map(Number)
  const isSunday = new Date(Date.UTC(year, month - 1, day)).getUTCDay() === 0
  const open = isSunday ? service.sun_open : service.mon_sat_open
  const close = isSunday ? service.sun_close : service.mon_sat_close
  if (!open || !close) return null
  return `${formatTimeLabel(open)} – ${formatTimeLabel(close)}`
}

export function DateStep({
  service,
  date,
  onSelect,
  onBack,
  onNext,
}: DateStepProps) {
  const todayString = currentColomboDate()
  const lastString = latestBookableDate()
  const today = parseDateString(todayString)
  const last = parseDateString(lastString)
  const selected = date ? parseDateString(date) : undefined
  const hours = date ? openingHoursFor(service, date) : null

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-xl font-semibold text-brand-dark-green">
          Choose a date
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          You can book from today up to 30 days ahead.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-[auto_minmax(0,1fr)] md:items-start">
        <div className="w-fit max-w-full overflow-x-auto rounded-xl border border-brand-green/10 bg-white p-1">
          <Calendar
            mode="single"
            selected={selected}
            onSelect={(day) => {
              if (day) onSelect(toDateString(day))
            }}
            disabled={[{ before: today }, { after: last }]}
            defaultMonth={selected ?? today}
            className="mx-auto"
          />
        </div>

        <div
          className="rounded-xl bg-brand-light-green/60 p-4 text-sm ring-1 ring-brand-green/10"
          aria-live="polite"
        >
          {date ? (
            <div className="space-y-3">
              <p className="flex items-center gap-2 font-medium text-brand-dark-green">
                <CalendarDays className="size-4" aria-hidden="true" />
                {formatDateDisplay(date)}
              </p>
              <p className="flex items-start gap-2 text-foreground/80">
                <Clock
                  className="mt-0.5 size-4 shrink-0 text-brand-green"
                  aria-hidden="true"
                />
                {hours ? (
                  <span>
                    <span className="block font-medium text-brand-dark-green">
                      {service.name}
                    </span>
                    Opening hours: {hours}
                  </span>
                ) : (
                  <span>
                    <span className="block font-medium text-brand-dark-green">
                      {service.name}
                    </span>
                    Closed on this day. Please choose another date.
                  </span>
                )}
              </p>
            </div>
          ) : (
            <p className="text-muted-foreground">
              Select a date to see the opening hours and available times.
            </p>
          )}
        </div>
      </div>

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
          disabled={!date}
          className="h-11 px-6 text-base"
        >
          Next: Choose time
        </Button>
      </div>
    </div>
  )
}
