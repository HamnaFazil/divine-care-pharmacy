// Display helpers for the booking screens. They follow the team formats:
// dates as DD/MM/YYYY and times as 12-hour (8:30 am), Colombo time.
// Pending TH-1b: swap these for formatDate and formatTime from
// src/lib/format.ts when that file is merged into develop.

export function parseDateString(date: string): Date {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function toDateString(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

/** "2026-12-31" -> "31/12/2026" */
export function formatDateDisplay(date: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return date
  const [year, month, day] = date.split('-')
  return `${day}/${month}/${year}`
}

/** "14:30" or "14:30:00" -> "2:30 pm" */
export function formatTimeLabel(time: string): string {
  const [hoursRaw, minutesRaw = '00'] = time.split(':')
  const hours = Number(hoursRaw)
  if (!Number.isInteger(hours) || hours < 0 || hours > 23) return time
  const minutes = minutesRaw.slice(0, 2)
  const suffix = hours < 12 ? 'am' : 'pm'
  const hour12 = hours % 12 === 0 ? 12 : hours % 12
  return `${hour12}:${minutes} ${suffix}`
}
