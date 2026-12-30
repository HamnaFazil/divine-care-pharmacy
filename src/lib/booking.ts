import 'server-only'
import { z } from 'zod'
import {
  currentColomboDate,
  getDaySlots,
  isUuid,
  isValidDateString,
  latestBookableDate,
} from './slots'
import { pharmacy } from './pharmacy-info'

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/
const REFERENCE_PATTERN = /^DC-\d{4,}$/

/**
 * Accepts Sri Lankan numbers as 077 325 4201, 0773254201, 077-325-4201,
 * +94 77 325 4201 or 94773254201. Returns E.164 form (+94773254201) or null.
 */
export function normalizeSriLankanPhone(value: string): string | null {
  const compact = value.trim().replace(/[\s\-().]/g, '')
  let digits: string | null = null

  if (/^0[1-9]\d{8}$/.test(compact)) digits = compact.slice(1)
  else if (/^94[1-9]\d{8}$/.test(compact)) digits = compact.slice(2)
  else if (/^\+94[1-9]\d{8}$/.test(compact)) digits = compact.slice(3)

  return digits ? `+94${digits}` : null
}

// Pending Hamna's shared src/lib/validation.ts. Each schema below is
// exported so it can be replaced by an import when that file is merged.
export const nameSchema = z
  .string()
  .trim()
  .min(2, 'Enter the full name')
  .max(80, 'Name must be 80 characters or less')
  .refine(
    (value) => /^[\p{L}\p{M} .'-]+$/u.test(value),
    'Name can only include letters, spaces, hyphens and apostrophes',
  )
  .refine(
    (value) => (value.match(/[\p{L}\p{M}]/gu) ?? []).length >= 2,
    'Enter at least two letters',
  )

export const phoneSchema = z
  .string()
  .trim()
  .min(1, 'Phone number is required')
  .max(20, 'Phone number is too long')
  .refine(
    (value) => normalizeSriLankanPhone(value) !== null,
    'Enter a valid Sri Lankan phone number',
  )
  .transform((value) => normalizeSriLankanPhone(value) as string)

const emailSchema = z.email('Enter a valid email address')

export const optionalEmail = z
  .string()
  .trim()
  .max(254, 'Email address is too long')
  .optional()
  .refine(
    (value) => !value || emailSchema.safeParse(value).success,
    'Enter a valid email address',
  )
  .transform((value) => (value ? value : undefined))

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
    email: optionalEmail,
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

export type CreateAppointmentResult =
  | { ok: true; reference: string }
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

type NewAppointmentRow = {
  service_id: string
  appointment_date: string
  start_time: string
  customer_name: string
  customer_phone: string
  customer_email: string | null
  notes: string | null
  status: 'pending'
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

// DATABASE INTEGRATION PENDING
// Requires HA-1a (admin Supabase client) and TH-1a (appointments table).
// When the dependencies are merged, replace the body of insertAppointment with:
//
// const supabase = createAdminClient()
// const { data, error } = await supabase
//   .from('appointments')
//   .insert(row)
//   .select('reference')
//   .single()
// if (error) {
//   if (error.code === '23505') {
//     return {
//       ok: false,
//       error: 'That time was just booked. Please choose another.',
//       slotUnavailable: true,
//     }
//   }
//   console.error('createAppointment insert failed', error.code ?? 'unknown')
//   return {
//     ok: false,
//     error: 'Could not save your appointment. Please try again.',
//   }
// }
// return { ok: true, reference: data.reference }
async function insertAppointment(
  row: NewAppointmentRow,
): Promise<CreateAppointmentResult> {
  void row
  return {
    ok: false,
    error: `Online booking is not available right now. Please call ${pharmacy.phoneDisplay} to book.`,
  }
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

export async function createAppointment(
  input: unknown,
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

  const validated = validateAppointmentInput(input)
  if (!validated.ok) {
    return {
      ok: false,
      error: 'Please check the form and try again.',
      fieldErrors: validated.fieldErrors,
    }
  }

  const data = validated.data

  try {
    // getDaySlots checks that the service exists and is active, applies the
    // opening hours, and marks booked times unavailable.
    const slots = await getDaySlots(data.serviceId, data.date)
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

    const result = await insertAppointment({
      service_id: data.serviceId,
      appointment_date: data.date,
      start_time: data.time,
      customer_name: data.name,
      customer_phone: data.phone,
      customer_email: data.email ?? null,
      notes: data.notes ?? null,
      status: 'pending',
    })

    if (!result.ok) return result
    return { ok: true, reference: result.reference }
  } catch (error) {
    console.error(
      'createAppointment failed',
      error instanceof Error ? error.message : 'unknown error',
    )
    return {
      ok: false,
      error: 'Could not save your appointment. Please try again.',
    }
  }
}

/**
 * Loads only the safe fields for the confirmation page.
 * Never returns the customer's name, phone, email or notes.
 */
export async function getBookingConfirmation(
  reference: string,
): Promise<BookingConfirmation | null> {
  const cleanReference = reference.trim().toUpperCase()
  if (!REFERENCE_PATTERN.test(cleanReference)) return null

  // DATABASE INTEGRATION PENDING
  // Requires HA-1a (admin Supabase client) and TH-1a (appointments table).
  // When the dependencies are merged, replace this return with:
  //
  // const supabase = createAdminClient()
  // const { data, error } = await supabase
  //   .from('appointments')
  //   .select('reference, appointment_date, start_time, status, services(name)')
  //   .eq('reference', cleanReference)
  //   .maybeSingle()
  // if (error) throw new Error('Could not load appointment')
  // if (!data) return null
  // return {
  //   reference: data.reference,
  //   serviceName: data.services?.name ?? 'Appointment',
  //   date: data.appointment_date,
  //   time: data.start_time.slice(0, 5),
  //   status: data.status as BookingStatus,
  // }
  return null
}
