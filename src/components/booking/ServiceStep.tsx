'use client'

import {
  Clock,
  FlaskConical,
  Gauge,
  HeartPulse,
  Pill,
  Stethoscope,
  TestTube,
  Check,
  type LucideIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Service } from '@/lib/services'
import { cn } from '@/lib/utils'

const iconsBySlug: Record<string, LucideIcon> = {
  'doctor-channeling': Stethoscope,
  'blood-testing': TestTube,
  'urine-testing': FlaskConical,
  'blood-pressure': HeartPulse,
  'blood-sugar': Gauge,
}

type ServiceStepProps = {
  services: Service[]
  selectedServiceId: string | null
  onSelect: (serviceId: string) => void
  onNext: () => void
}

export function ServiceStep({
  services,
  selectedServiceId,
  onSelect,
  onNext,
}: ServiceStepProps) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-xl font-semibold text-brand-dark-green">
          Choose a service
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Select the service you would like to book.
        </p>
      </div>

      <fieldset>
        <legend className="sr-only">Services</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {services.map((service) => {
            const Icon = iconsBySlug[service.slug] ?? Pill
            const selected = service.id === selectedServiceId
            return (
              <label
                key={service.id}
                className={cn(
                  'flex cursor-pointer items-start gap-3 rounded-xl border-2 bg-white p-4 transition-colors has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50',
                  selected
                    ? 'border-primary bg-brand-light-green/50'
                    : 'border-brand-green/15 hover:border-brand-green/40 hover:bg-brand-light-green/30',
                )}
              >
                <input
                  type="radio"
                  name="service"
                  value={service.id}
                  checked={selected}
                  onChange={() => onSelect(service.id)}
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-light-green text-brand-green"
                >
                  <Icon className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-start justify-between gap-2">
                    <span className="font-heading font-semibold text-brand-dark-green">
                      {service.name}
                    </span>
                    {selected && (
                      <span
                        aria-hidden="true"
                        className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"
                      >
                        <Check className="size-3.5" />
                      </span>
                    )}
                  </span>
                  {service.description && (
                    <span className="mt-1 block text-sm text-muted-foreground">
                      {service.description}
                    </span>
                  )}
                  <span className="mt-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <Clock className="size-3.5" aria-hidden="true" />
                    About {service.duration_minutes}{' '}
                    {service.duration_minutes === 1 ? 'minute' : 'minutes'}
                  </span>
                </span>
              </label>
            )
          })}
        </div>
      </fieldset>

      <div className="flex justify-end">
        <Button
          type="button"
          onClick={onNext}
          disabled={!selectedServiceId}
          className="h-11 px-6 text-base"
        >
          Next: Choose date
        </Button>
      </div>
    </div>
  )
}
