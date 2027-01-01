import Link from 'next/link'
import {
  Clock,
  FlaskConical,
  Gauge,
  HeartPulse,
  Pill,
  Stethoscope,
  TestTube,
  type LucideIcon,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { buttonVariants } from '@/components/ui/button'
import { pharmacy } from '@/lib/pharmacy-info'
import type { Service } from '@/lib/services'
import { cn } from '@/lib/utils'

const iconsBySlug: Record<string, LucideIcon> = {
  'doctor-channeling': Stethoscope,
  'blood-testing': TestTube,
  'urine-testing': FlaskConical,
  'blood-pressure': HeartPulse,
  'blood-sugar': Gauge,
}

function formatDuration(minutes: number) {
  return `About ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`
}

export function ServiceCard({ service }: { service: Service }) {
  const Icon = iconsBySlug[service.slug] ?? Pill

  return (
    <Card className="h-full gap-5 p-6 ring-brand-green/10">
      <div
        aria-hidden="true"
        className="flex size-14 shrink-0 items-center justify-center rounded-full bg-brand-light-green text-brand-green"
      >
        <Icon className="size-7" />
      </div>

      <div className="flex flex-1 flex-col gap-2">
        <h3 className="font-heading text-lg leading-snug font-semibold text-brand-dark-green">
          {service.name}
        </h3>
        {service.description && (
          <p className="text-sm text-muted-foreground">{service.description}</p>
        )}

        {service.slug === 'doctor-channeling' && (
          <div className="mt-1 rounded-lg bg-brand-light-green/70 px-3 py-2.5 text-sm text-brand-dark-green">
            <p className="font-medium">{pharmacy.doctorName}</p>
            <p className="mt-0.5">
              Evening hours: {pharmacy.doctorHours}
              {!pharmacy.doctorHoursConfirmed && (
                <span className="block text-xs text-muted-foreground">
                  Pending pharmacy confirmation
                </span>
              )}
            </p>
          </div>
        )}

        <p className="mt-auto flex items-center gap-1.5 pt-2 text-sm text-muted-foreground">
          <Clock className="size-4 shrink-0" aria-hidden="true" />
          {formatDuration(service.duration_minutes)}
        </p>
      </div>

      <Link
        href={`/book?service=${encodeURIComponent(service.slug)}`}
        aria-label={`Book ${service.name} now`}
        className={cn(
          buttonVariants({ className: 'h-10 w-full' }),
          'focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
        )}
      >
        Book Now
      </Link>
    </Card>
  )
}
