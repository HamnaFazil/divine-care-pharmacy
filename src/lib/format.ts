/**
 * Shared formatting helpers for Divine Care Pharmacy.
 *
 * Times are shown in Asia/Colombo. Money is shown as `Rs. 1,250.00` and dates
 * as `DD/MM/YYYY`. The staff shell, public pages and reports all use these
 * helpers, so the formats stay the same everywhere.
 */

/** Today's date in Asia/Colombo, as `YYYY-MM-DD`. */
export function todayInColombo(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' }).format(
    new Date(),
  )
}

/** Minutes since midnight in Asia/Colombo. */
export function nowMinutesInColombo(): number {
  const t = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Colombo',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date())
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

/** Weekday of an ISO date (`YYYY-MM-DD`). 0 = Sunday ... 6 = Saturday. */
export function weekdayOf(iso: string): number {
  return new Date(iso + 'T12:00:00Z').getUTCDay()
}

/** Money in Sri Lankan rupees, for example `Rs. 1,250.00`. */
export function formatRs(n: number): string {
  return (
    'Rs. ' +
    n.toLocaleString('en-LK', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  )
}

/** Date from an ISO date (`YYYY-MM-DD`) as `DD/MM/YYYY`. */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

/** Time from `HH:MM` as 12-hour time, for example `8:30 am`. */
export function formatTime(t: string): string {
  const [h, m] = t.split(':').map(Number)
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'pm' : 'am'}`
}
