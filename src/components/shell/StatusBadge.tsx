import { cn } from '@/lib/utils'

/**
 * A status label with a pale tint, dark text and always a text label.
 * Colour alone is never the message, so the label stays readable for everyone.
 */

type Tone = 'green' | 'amber' | 'red' | 'grey'

const TONE_CLASSES: Record<Tone, string> = {
  green: 'border-green-200 bg-green-50 text-green-800',
  amber: 'border-amber-200 bg-amber-50 text-amber-800',
  red: 'border-red-200 bg-red-50 text-red-800',
  grey: 'border-slate-200 bg-slate-100 text-slate-700',
}

type StatusBadgeProps =
  | {
      kind: 'appointment'
      status: 'pending' | 'confirmed' | 'completed' | 'cancelled'
    }
  | {
      kind: 'stock'
      status: 'in_stock' | 'low_stock' | 'out_of_stock'
    }
  | {
      kind: 'active'
      status: 'active' | 'inactive'
    }

const LABELS: Record<string, { label: string; tone: Tone }> = {
  // appointments
  pending: { label: 'Pending', tone: 'amber' },
  confirmed: { label: 'Confirmed', tone: 'green' },
  completed: { label: 'Completed', tone: 'grey' },
  cancelled: { label: 'Cancelled', tone: 'red' },
  // stock
  in_stock: { label: 'In Stock', tone: 'green' },
  low_stock: { label: 'Low Stock', tone: 'amber' },
  out_of_stock: { label: 'Out of Stock', tone: 'red' },
  // active state
  active: { label: 'Active', tone: 'green' },
  inactive: { label: 'Inactive', tone: 'grey' },
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const entry = LABELS[status] ?? { label: status, tone: 'grey' as Tone }

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap',
        TONE_CLASSES[entry.tone],
      )}
    >
      {entry.label}
    </span>
  )
}
