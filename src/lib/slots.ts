export type DaySlot = {
  time: string
  available: boolean
}

export type SlotService = {
  duration_minutes: number
  mon_sat_open: string | null
  mon_sat_close: string | null
  sun_open: string | null
  sun_close: string | null
}

// Asia/Colombo is UTC+05:30 all year (no daylight saving).
const COLOMBO_OFFSET_MINUTES = 5 * 60 + 30
// A slot must start at least this many minutes from now on the same day.
const SLOT_LEAD_MINUTES = 30
// Appointments can be booked from today up to this many days ahead.
const BOOKING_WINDOW_DAYS = 30

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5))
const fmt = (m: number) =>
  `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

export function generateSlots(
  open: string,
  close: string,
  minutes: number,
): string[] {
  if (!TIME_PATTERN.test(open) || !TIME_PATTERN.test(close)) return []
  if (!Number.isInteger(minutes) || minutes <= 0) return []

  const start = toMin(open)
  const end = toMin(close)
  const out: string[] = []

  for (let m = start; m + minutes <= end; m += minutes) out.push(fmt(m))
  return out
}

export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value)
}

export function isValidDateString(date: string): boolean {
  if (!DATE_PATTERN.test(date)) return false
  const [year, month, day] = date.split('-').map(Number)
  const parsed = new Date(Date.UTC(year, month - 1, day))
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  )
}

function colomboClock(now: Date = new Date()) {
  const shifted = new Date(now.getTime() + COLOMBO_OFFSET_MINUTES * 60_000)
  return {
    date: `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, '0')}-${String(shifted.getUTCDate()).padStart(2, '0')}`,
    minutes: shifted.getUTCHours() * 60 + shifted.getUTCMinutes(),
  }
}

/** Today's date in Asia/Colombo as YYYY-MM-DD. */
export function currentColomboDate(now: Date = new Date()): string {
  return colomboClock(now).date
}

/** The last date a customer can book, 30 days from today in Asia/Colombo. */
export function latestBookableDate(now: Date = new Date()): string {
  const [year, month, day] = colomboClock(now).date.split('-').map(Number)
  const target = new Date(Date.UTC(year, month - 1, day + BOOKING_WINDOW_DAYS))
  return `${target.getUTCFullYear()}-${String(target.getUTCMonth() + 1).padStart(2, '0')}-${String(target.getUTCDate()).padStart(2, '0')}`
}

/** True when date is today or up to 30 days ahead in Asia/Colombo. */
export function isBookableDate(date: string, now: Date = new Date()): boolean {
  if (!isValidDateString(date)) return false
  const today = colomboClock(now).date
  return date >= today && date <= latestBookableDate(now)
}

function weekdayOfDate(date: string): number {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay()
}

/**
 * Pure slot builder. Uses the Sunday hours on Sunday and the Monday to
 * Saturday hours on other days. Booked times and times inside the lead
 * time on today are marked unavailable. Never contains customer data.
 */
export function buildDaySlots(
  service: SlotService,
  date: string,
  bookedTimes: Iterable<string>,
  now: Date = new Date(),
): DaySlot[] {
  if (!isValidDateString(date)) return []

  const clock = colomboClock(now)
  if (date < clock.date) return []

  const isSunday = weekdayOfDate(date) === 0
  const open = isSunday ? service.sun_open : service.mon_sat_open
  const close = isSunday ? service.sun_close : service.mon_sat_close
  if (!open || !close) return []

  const slots = generateSlots(open, close, service.duration_minutes)
  if (slots.length === 0) return []

  // Postgres time values can arrive as "09:00:00". Compare as "09:00".
  const booked = new Set<string>()
  for (const time of bookedTimes) booked.add(time.slice(0, 5))

  return slots.map((time) => {
    const tooSoon =
      date === clock.date && toMin(time) < clock.minutes + SLOT_LEAD_MINUTES
    return { time, available: !tooSoon && !booked.has(time) }
  })
}

/**
 * Returns the slots for one service on one date, with booked times marked
 * unavailable. Returns [] for an invalid service id, an invalid date, or a
 * date outside the booking window.
 */
export async function getDaySlots(
  serviceId: string,
  date: string,
): Promise<DaySlot[]> {
  if (!isUuid(serviceId) || !isValidDateString(date)) return []
  if (!isBookableDate(date)) return []

  // DATABASE INTEGRATION PENDING
  // Requires HA-1a (admin Supabase client) and TH-1a (services and
  // appointments tables). It fails closed (returns []) until then.
  // When the dependencies are merged, replace this return with:
  //
  // const supabase = createAdminClient()
  // const { data: service, error: serviceError } = await supabase
  //   .from('services')
  //   .select('duration_minutes, mon_sat_open, mon_sat_close, sun_open, sun_close')
  //   .eq('id', serviceId)
  //   .eq('is_active', true)
  //   .maybeSingle()
  // if (serviceError) throw new Error('Could not load service')
  // if (!service) return []
  //
  // const { data: booked, error: bookedError } = await supabase
  //   .from('appointments')
  //   .select('start_time')
  //   .eq('service_id', serviceId)
  //   .eq('appointment_date', date)
  //   .in('status', ['pending', 'confirmed'])
  // if (bookedError) throw new Error('Could not load booked times')
  //
  // return buildDaySlots(
  //   service,
  //   date,
  //   (booked ?? []).map((row) => row.start_time),
  // )
  return []
}
