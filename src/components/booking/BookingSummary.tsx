import { cn } from '@/lib/utils'
import { formatDateDisplay, formatTimeLabel } from './format'

type BookingSummaryProps = {
  serviceName: string
  date: string
  time: string
  title?: string
  className?: string
}

export function BookingSummary({
  serviceName,
  date,
  time,
  title = 'Booking summary',
  className,
}: BookingSummaryProps) {
  return (
    <div
      className={cn(
        'rounded-xl bg-brand-light-green/60 p-5 ring-1 ring-brand-green/10',
        className,
      )}
    >
      <h3 className="font-heading text-base font-semibold text-brand-dark-green">
        {title}
      </h3>
      <dl className="mt-3 space-y-2.5 text-sm">
        <div>
          <dt className="text-xs font-medium text-muted-foreground uppercase">
            Service
          </dt>
          <dd className="mt-0.5 font-medium text-brand-dark-green">
            {serviceName}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-muted-foreground uppercase">
            Date
          </dt>
          <dd className="mt-0.5 text-foreground">{formatDateDisplay(date)}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-muted-foreground uppercase">
            Time
          </dt>
          <dd className="mt-0.5 text-foreground">
            {formatTimeLabel(time)}
          </dd>
        </div>
      </dl>
    </div>
  )
}
