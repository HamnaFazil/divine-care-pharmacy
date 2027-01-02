// Pure date helpers safe for client and server. Kept separate from slots.ts
// because slots.ts is server-only (it reads the database).

const COLOMBO_OFFSET_MINUTES = 5 * 60 + 30
const BOOKING_WINDOW_DAYS = 30

export function colomboClock(now: Date = new Date()) {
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
