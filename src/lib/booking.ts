import 'server-only'

import { createHash, randomBytes } from 'node:crypto'
import { z } from 'zod'
import {
  currentColomboDate,
  getDaySlots,
  isUuid,
  isValidDateString,
  latestBookableDate,
  type DaySlot,
} from './slots.ts'
import {
  firstError,
  nameSchema,
  optionalEmail,
  phoneSchema,
} from './validation.ts'

export { nameSchema, optionalEmail, phoneSchema } from './validation.ts'

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/

// Shared validation checks the email format. Keep the existing length cap.
const appointmentEmailSchema = optionalEmail.refine(
  (value) => value === undefined || value.length <= 254,
  'Email address is too long',
)
const REFERENCE_PATTERN = /^DC-\d{4,}$/
const CONFIRMATION_TOKEN_BYTES = 32
// 32 random bytes in base64url form are always 43 characters.
const CONFIRMATION_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/
// SHA-256 output as 64 lowercase hex characters.
const CONFIRMATION_TOKEN_HASH_PATTERN = /^[0-9a-f]{64}$/
export const CONFIRMATION_SELECT =
  'reference, appointment_date, start_time, status, services(name)'
const BOOKING_STATUSES: readonly BookingStatus[] = [
  'pending',
  'confirmed',
  'completed',
  'cancelled',
]

/**
 * Creates a random confirmation token for one booking. The token goes only to
 * the customer's confirmation link. The database stores only its hash.
 */
export function generateConfirmationToken(): string {
  return randomBytes(CONFIRMATION_TOKEN_BYTES).toString('base64url')
}

/** SHA-256 hash of a confirmation token, as lowercase hex. */
export function hashConfirmationToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex')
}

/** True only for a 64-character lowercase hexadecimal SHA-256 hash. */
export function isValidConfirmationTokenHash(value: unknown): value is string {
  return typeof value === 'string' && CONFIRMATION_TOKEN_HASH_PATTERN.test(value)
}

export const appointmentInputSchema = z
  .object({
    serviceId: z
      .string()
      .trim()
      .refine((value) => isUuid(value), 'Choose a valid service'),
    date: z
      .string()
      .trim()
      .refine((value) => isValidDateString(value), 'Choose a valid date')
      .refine(
        (value) =>
          !isValidDateString(value) || value >= currentColomboDate(),
        'Choose today or a later date',
      )
      .refine(
        (value) =>
          !isValidDateString(value) ||
          value < currentColomboDate() ||
          value <= latestBookableDate(),
        'Choose a date within 30 days from today',
      ),
    time: z
      .string()
      .trim()
      .regex(TIME_PATTERN, 'Choose a valid time'),
    name: nameSchema,
    phone: phoneSchema,
    email: appointmentEmailSchema,
    notes: z
      .string()
      .trim()
      .max(300, 'Notes must be 300 characters or less')
      .optional()
      .transform((value) => (value ? value : undefined)),
    // Honeypot. Real visitors never see or fill this field.
    website: z
      .string()
      .max(0, 'Invalid submission')
      .optional()
      .transform(() => undefined),
  })
  .strict()

export type AppointmentInput = z.input<typeof appointmentInputSchema>
export type AppointmentPayload = z.output<typeof appointmentInputSchema>

export type InsertAppointmentResult =
  | { ok: true; reference: string }
  | {
      ok: false
      error: string
      fieldErrors?: Record<string, string[]>
      slotUnavailable?: boolean
    }

export type CreateAppointmentResult =
  | { ok: true; reference: string; confirmationToken: string }
  | {
      ok: false
      error: string
      fieldErrors?: Record<string, string[]>
      slotUnavailable?: boolean
    }

export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled'

export type BookingConfirmation = {
  reference: string
  serviceName: string
  date: string
  time: string
  status: BookingStatus
}

export type NewAppointmentRow = {
  service_id: string
  appointment_date: string
  start_time: string
  customer_name: string
  customer_phone: string
  customer_email: string | null
  notes: string | null
  status: 'pending'
  // SHA-256 hash of the confirmation token. The raw token is never stored.
  confirmation_token_hash: string
}

/**
 * The small part of the Supabase insert builder that booking uses. Keeping it
 * structural lets unit tests pass a plain fake object without a database,
 * environment variables or the Next.js runtime.
 */
export type BookingClient = {
  from: (table: 'appointments') => {
    insert: (row: NewAppointmentRow) => {
      select: (columns: 'reference') => {
        single: () => PromiseLike<{ data: unknown; error: unknown }>
      }
    }
  }
}

/**
 * The small part of the Supabase query builder that confirmation lookup uses.
 * The lookup always filters on both the reference and the token hash.
 */
export type ConfirmationClient = {
  from: (table: 'appointments') => {
    select: (columns: string) => {
      eq: (
        column: 'reference' | 'confirmation_token_hash',
        value: string,
      ) => {
        eq: (
          column: 'reference' | 'confirmation_token_hash',
          value: string,
        ) => {
          maybeSingle: () => PromiseLike<{ data: unknown; error: unknown }>
        }
      }
    }
  }
}

type ErrorWithCode = { code?: unknown }

function errorCode(error: unknown): string {
  const code = (error as ErrorWithCode | null)?.code
  return typeof code === 'string' ? code : 'unknown'
}

function toFieldErrors(error: z.ZodError): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {}
  for (const issue of error.issues) {
    const key = issue.path[0]
    if (typeof key !== 'string') continue
    const list = fieldErrors[key] ?? []
    list.push(issue.message)
    fieldErrors[key] = list
  }
  return fieldErrors
}

export type ValidateAppointmentResult =
  | { ok: true; data: AppointmentPayload }
  | { ok: false; fieldErrors: Record<string, string[]> }

/** Runs the shared Zod schema without saving anything. */
export function validateAppointmentInput(
  input: unknown,
): ValidateAppointmentResult {
  const parsed = appointmentInputSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, fieldErrors: toFieldErrors(parsed.error) }
  }
  return { ok: true, data: parsed.data }
}

/**
 * Inserts one pending appointment through the given client and returns only
 * the generated reference. PostgreSQL error 23505 means the unique index on
 * (service_id, appointment_date, start_time) rejected a duplicate booking.
 * No raw database error text is returned to the caller.
 */
export async function insertAppointment(
  client: BookingClient,
  row: NewAppointmentRow,
): Promise<InsertAppointmentResult> {
  // Check the token hash before any database call. The database CHECK
  // constraint is a second guard. Never log or return the hash value.
  if (
    typeof row !== 'object' ||
    row === null ||
    !isValidConfirmationTokenHash(row.confirmation_token_hash)
  ) {
    console.error('insertAppointment: invalid confirmation token hash')
    return {
      ok: false,
      error: 'Could not save your appointment. Please try again.',
    }
  }

  try {
    const { data, error } = await client
      .from('appointments')
      .insert(row)
      .select('reference')
      .single()

    if (error) {
      if (errorCode(error) === '23505') {
        return {
          ok: false,
          error: 'That time was just booked. Please choose another.',
          slotUnavailable: true,
        }
      }

      console.error(
        'insertAppointment: could not save appointment',
        errorCode(error),
      )
      return {
        ok: false,
        error: 'Could not save your appointment. Please try again.',
      }
    }

    const reference = (data as { reference?: unknown } | null)?.reference
    if (typeof reference !== 'string' || !REFERENCE_PATTERN.test(reference)) {
      console.error('insertAppointment: missing booking reference')
      return {
        ok: false,
        error: 'Could not save your appointment. Please try again.',
      }
    }

    return { ok: true, reference }
  } catch (error) {
    console.error(
      'insertAppointment: could not save appointment',
      errorCode(error),
    )
    return {
      ok: false,
      error: 'Could not save your appointment. Please try again.',
    }
  }
}

export type BookingDeps = {
  getSlots?: (serviceId: string, date: string) => Promise<DaySlot[]>
  insert?: (row: NewAppointmentRow) => Promise<InsertAppointmentResult>
}

export async function createAppointment(
  input: unknown,
  deps: BookingDeps = {},
): Promise<CreateAppointmentResult> {
  // Reject a filled honeypot before anything else, with a generic message.
  if (typeof input === 'object' && input !== null && 'website' in input) {
    const honeypot = (input as { website?: unknown }).website
    if (typeof honeypot === 'string' && honeypot.trim() !== '') {
      return {
        ok: false,
        error: 'Could not create your appointment. Please try again.',
      }
    }
  }

  const parsed = appointmentInputSchema.safeParse(input)
  if (!parsed.success) {
    return {
      ok: false,
      error: firstError(parsed.error),
      fieldErrors: toFieldErrors(parsed.error),
    }
  }

  const data = parsed.data

  try {
    // getSlots checks that the service exists and is active, applies the
    // opening hours, and marks booked times unavailable.
    const getSlots = deps.getSlots ?? getDaySlots
    const slots = await getSlots(data.serviceId, data.date)
    if (slots.length === 0) {
      return {
        ok: false,
        error: 'No times are available on this day. Please choose another date.',
        slotUnavailable: true,
      }
    }

    const slot = slots.find((item) => item.time === data.time)
    if (!slot || !slot.available) {
      return {
        ok: false,
        error: 'That time is no longer available. Please choose another time.',
        slotUnavailable: true,
      }
    }

    const confirmationToken = generateConfirmationToken()
    const confirmationTokenHash = hashConfirmationToken(confirmationToken)

    // Validate the hash before any database insertion. Stop safely on failure.
    if (!isValidConfirmationTokenHash(confirmationTokenHash)) {
      console.error('createAppointment: invalid confirmation token hash')
      return {
        ok: false,
        error: 'Could not save your appointment. Please try again.',
      }
    }

    const row: NewAppointmentRow = {
      service_id: data.serviceId,
      appointment_date: data.date,
      start_time: data.time,
      customer_name: data.name,
      customer_phone: data.phone,
      customer_email: data.email ? data.email : null,
      notes: data.notes ?? null,
      status: 'pending',
      confirmation_token_hash: confirmationTokenHash,
    }

    const insert =
      deps.insert ??
      (async (newRow: NewAppointmentRow) => {
        // Loaded inside the function so unit tests can import this module
        // without the Next.js server runtime or a service-role key.
        const { createAdminClient } = await import('@/lib/supabase/admin')
        const client = createAdminClient()
        return insertAppointment(client as unknown as BookingClient, newRow)
      })

    const result = await insert(row)
    if (!result.ok) return result
    // The raw token is returned only to this trusted server-side flow.
    return {
      ok: true,
      reference: result.reference,
      confirmationToken,
    }
  } catch (error) {
    console.error(
      'createAppointment: could not save appointment',
      errorCode(error),
    )
    return {
      ok: false,
      error: 'Could not save your appointment. Please try again.',
    }
  }
}

function isBookingStatus(value: unknown): value is BookingStatus {
  return (
    typeof value === 'string' &&
    BOOKING_STATUSES.includes(value as BookingStatus)
  )
}

/**
 * Looks up one booking by reference AND token hash. The token is checked
 * before any database call. It never queries by reference alone.
 *
 * Returns only the safe confirmation fields. It never returns the customer's
 * name, phone, email, notes or the token hash. A database error throws a
 * controlled, generic error without raw database details.
 */
export async function queryBookingConfirmation(
  client: ConfirmationClient,
  reference: string,
  token: string,
): Promise<BookingConfirmation | null> {
  if (typeof reference !== 'string' || typeof token !== 'string') return null

  const cleanReference = reference.trim().toUpperCase()
  if (!REFERENCE_PATTERN.test(cleanReference)) return null
  if (!CONFIRMATION_TOKEN_PATTERN.test(token)) return null

  const tokenHash = hashConfirmationToken(token)

  const { data, error } = await client
    .from('appointments')
    .select(CONFIRMATION_SELECT)
    .eq('reference', cleanReference)
    .eq('confirmation_token_hash', tokenHash)
    .maybeSingle()

  if (error) {
    console.error(
      'queryBookingConfirmation: could not load appointment',
      errorCode(error),
    )
    throw new Error('Could not load appointment')
  }

  if (!data || typeof data !== 'object') return null
  const row = data as Record<string, unknown>
  const service = row.services as { name?: unknown } | null | undefined

  if (
    typeof row.reference !== 'string' ||
    row.reference.toUpperCase() !== cleanReference ||
    typeof row.appointment_date !== 'string' ||
    typeof row.start_time !== 'string' ||
    !isBookingStatus(row.status)
  ) {
    return null
  }

  return {
    reference: row.reference,
    serviceName:
      typeof service?.name === 'string' && service.name.length > 0
        ? service.name
        : 'Appointment',
    date: row.appointment_date,
    time: row.start_time.slice(0, 5),
    status: row.status,
  }
}

/**
 * Loads only the safe fields for the confirmation page. Both a reference and
 * the matching confirmation token are required. The reference on its own
 * always returns null.
 */
export async function getBookingConfirmation(
  reference: string,
  token: string,
): Promise<BookingConfirmation | null> {
  if (typeof reference !== 'string' || typeof token !== 'string') return null

  const cleanReference = reference.trim().toUpperCase()
  if (!REFERENCE_PATTERN.test(cleanReference)) return null
  if (!CONFIRMATION_TOKEN_PATTERN.test(token)) return null

  // Loaded inside the function so unit tests can import this module without
  // the Next.js server runtime or a service-role key.
  const { createAdminClient } = await import('@/lib/supabase/admin')
  const supabase = createAdminClient()

  return queryBookingConfirmation(
    supabase as unknown as ConfirmationClient,
    cleanReference,
    token,
  )
}
