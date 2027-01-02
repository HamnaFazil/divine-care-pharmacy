/**
 * Appointment rules shared by the staff appointments page and its server
 * action. The transition table is checked on the server, so the UI can only
 * offer actions that the server will accept.
 */

export const APPOINTMENT_STATUSES = [
  'pending',
  'confirmed',
  'completed',
  'cancelled',
] as const

export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number]

export type StatusTab = 'all' | AppointmentStatus

export const STATUS_TABS: { value: StatusTab; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
]

export const STATUS_LABELS: Record<AppointmentStatus, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

/** The only status changes staff may make on the appointments page. */
export const ALLOWED_TRANSITIONS: Record<
  AppointmentStatus,
  AppointmentStatus[]
> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
}

export function isAppointmentStatus(
  value: unknown,
): value is AppointmentStatus {
  return (
    typeof value === 'string' &&
    (APPOINTMENT_STATUSES as readonly string[]).includes(value)
  )
}

export function allowedNextStatuses(
  status: AppointmentStatus,
): AppointmentStatus[] {
  return ALLOWED_TRANSITIONS[status]
}

export function canTransition(
  from: AppointmentStatus,
  to: AppointmentStatus,
): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to)
}

export type AppointmentItem = {
  id: string
  reference: string
  customerName: string
  customerPhone: string
  serviceId: string
  serviceName: string
  /** ISO date, `YYYY-MM-DD`. */
  appointmentDate: string
  /** Time, `HH:MM`. */
  startTime: string
  status: AppointmentStatus
}

export type AppointmentFilters = {
  status: StatusTab
  search: string
  date: string
  /** Empty string means all services. */
  serviceId: string
}

export type AppointmentSearchParams = {
  status?: string | string[]
  q?: string | string[]
  date?: string | string[]
  service?: string | string[]
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function firstValue(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? ''
  return value ?? ''
}

/** Reads URL search params into safe filter values. */
export function parseAppointmentFilters(
  params: AppointmentSearchParams,
): AppointmentFilters {
  const status = firstValue(params.status)
  const date = firstValue(params.date)
  const service = firstValue(params.service)

  return {
    status: isAppointmentStatus(status) ? status : 'all',
    search: firstValue(params.q).trim().slice(0, 100),
    date: DATE_PATTERN.test(date) ? date : '',
    serviceId: UUID_PATTERN.test(service) ? service : '',
  }
}

/** Local numbers such as `077 325 4201` become `94773254201`. */
export function normalizePhoneDigits(value: string): string {
  let digits = value.replace(/\D/g, '')
  if (digits.length === 10 && digits.startsWith('0')) {
    digits = '94' + digits.slice(1)
  } else if (digits.length === 9) {
    digits = '94' + digits
  }
  return digits
}

export function phoneMatches(phone: string, query: string): boolean {
  const queryDigits = query.replace(/\D/g, '')
  if (!queryDigits) return false
  const phoneDigits = normalizePhoneDigits(phone)
  if (phoneDigits.includes(normalizePhoneDigits(queryDigits))) return true
  // A partially typed local number such as "077" should still match "+9477...".
  if (queryDigits.startsWith('0') && queryDigits.length > 2) {
    return phoneDigits.includes(queryDigits.slice(1))
  }
  return false
}

function matchesSearch(item: AppointmentItem, search: string): boolean {
  const query = search.trim().toLowerCase()
  if (!query) return true
  if (item.customerName.toLowerCase().includes(query)) return true
  return phoneMatches(item.customerPhone, query)
}

/** Filters by search, date and service. Does not apply the status tab. */
export function applyBaseFilters(
  items: AppointmentItem[],
  filters: Pick<AppointmentFilters, 'search' | 'date' | 'serviceId'>,
): AppointmentItem[] {
  return items.filter((item) => {
    if (filters.date && item.appointmentDate !== filters.date) return false
    if (filters.serviceId && item.serviceId !== filters.serviceId) {
      return false
    }
    return matchesSearch(item, filters.search)
  })
}

export function countByStatus(
  items: AppointmentItem[],
): Record<StatusTab, number> {
  const counts: Record<StatusTab, number> = {
    all: items.length,
    pending: 0,
    confirmed: 0,
    completed: 0,
    cancelled: 0,
  }
  for (const item of items) counts[item.status] += 1
  return counts
}

export function filterAppointments(
  items: AppointmentItem[],
  filters: AppointmentFilters,
): AppointmentItem[] {
  return applyBaseFilters(items, filters).filter(
    (item) => filters.status === 'all' || item.status === filters.status,
  )
}
