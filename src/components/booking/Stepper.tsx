import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

export type BookingStep = 1 | 2 | 3 | 4 | 5

const STEPS = [
  { step: 1, label: 'Service' },
  { step: 2, label: 'Date' },
  { step: 3, label: 'Time' },
  { step: 4, label: 'Details' },
  { step: 5, label: 'Confirm' },
] as const

export function Stepper({ current }: { current: BookingStep }) {
  return (
    <nav aria-label="Booking progress">
      <ol className="grid grid-cols-5 gap-1 sm:gap-2">
        {STEPS.map(({ step, label }) => {
          const isDone = step < current
          const isCurrent = step === current
          return (
            <li
              key={step}
              aria-current={isCurrent ? 'step' : undefined}
              className="flex flex-col items-center gap-1.5 text-center"
            >
              <span
                className={cn(
                  'flex size-8 items-center justify-center rounded-full border text-sm font-semibold transition-colors sm:size-9',
                  isDone && 'border-primary bg-primary text-primary-foreground',
                  isCurrent &&
                    'border-primary bg-brand-light-green text-brand-dark-green ring-2 ring-primary/40',
                  !isDone &&
                    !isCurrent &&
                    'border-brand-green/20 bg-white text-muted-foreground',
                )}
              >
                {isDone ? (
                  <Check className="size-4" aria-hidden="true" />
                ) : (
                  step
                )}
              </span>
              <span
                className={cn(
                  'text-[11px] leading-tight font-medium sm:text-xs',
                  isDone || isCurrent
                    ? 'text-brand-dark-green'
                    : 'text-muted-foreground',
                )}
              >
                {label}
              </span>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
