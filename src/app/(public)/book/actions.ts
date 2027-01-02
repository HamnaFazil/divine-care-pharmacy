'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

import { localRateLimitMessage } from '@/lib/auth-errors'
import {
  createAppointment,
  validateAppointmentInput,
} from '@/lib/booking'
import {
  checkBookingLimit,
  clientAddressFromHeaders,
  recordBookingAttempt,
} from '@/lib/rate-limit'
import { getDaySlots, type DaySlot } from '@/lib/slots'

export type GetSlotsResult =
  | { ok: true; slots: DaySlot[] }
  | { ok: false; error: string }

export type BookingFormState = {
  status: 'idle' | 'error'
  message?: string
  fieldErrors?: Record<string, string[]>
  slotUnavailable?: boolean
}

export type AppointmentFormInput = {
  serviceId: string
  date: string
  time: string
  name: string
  phone: string
  email: string
  notes: string
  website: string
}

export type ValidateDetailsResult =
  | { ok: true }
  | { ok: false; error?: string; fieldErrors: Record<string, string[]> }

/** Checks the details step with the shared Zod schema. Never saves data. */
export async function validateDetailsAction(
  input: AppointmentFormInput,
): Promise<ValidateDetailsResult> {
  try {
    const result = validateAppointmentInput({
      serviceId: input.serviceId,
      date: input.date,
      time: input.time,
      name: input.name,
      phone: input.phone,
      email: input.email,
      notes: input.notes,
      website: input.website,
    })
    if (!result.ok) {
      return { ok: false, fieldErrors: result.fieldErrors }
    }
    return { ok: true }
  } catch (error) {
    console.error(
      'validateDetailsAction failed',
      error instanceof Error ? error.message : 'unknown error',
    )
    return {
      ok: false,
      error: 'Could not check your details. Please try again.',
      fieldErrors: {},
    }
  }
}

export async function getSlotsAction(
  serviceId: string,
  date: string,
): Promise<GetSlotsResult> {
  if (typeof serviceId !== 'string' || typeof date !== 'string') {
    return { ok: false, error: 'Choose a service and a date.' }
  }

  try {
    const slots = await getDaySlots(serviceId, date)
    return { ok: true, slots }
  } catch (error) {
    console.error(
      'getSlotsAction failed',
      error instanceof Error ? error.message : 'unknown error',
    )
    return { ok: false, error: 'Could not load times. Please try again.' }
  }
}

export async function createAppointmentAction(
  _prevState: BookingFormState,
  formData: FormData,
): Promise<BookingFormState> {
  const read = (key: string) => {
    const value = formData.get(key)
    return typeof value === 'string' ? value : ''
  }

  const requestHeaders = await headers()
  const clientAddress = clientAddressFromHeaders(requestHeaders)

  const limitDecision = checkBookingLimit(clientAddress)
  if (!limitDecision.allowed) {
    return {
      status: 'error',
      message: localRateLimitMessage(limitDecision.retryAfterSeconds),
    }
  }

  recordBookingAttempt(clientAddress)

  let result
  try {
    result = await createAppointment({
      serviceId: read('serviceId'),
      date: read('date'),
      time: read('time'),
      name: read('name'),
      phone: read('phone'),
      email: read('email'),
      notes: read('notes'),
      website: read('website'),
    })
  } catch (error) {
    console.error(
      'createAppointmentAction failed',
      error instanceof Error ? error.message : 'unknown error',
    )
    return {
      status: 'error',
      message: 'Could not save your appointment. Please try again.',
    }
  }

  if (!result.ok) {
    return {
      status: 'error',
      message: result.error,
      fieldErrors: result.fieldErrors,
      slotUnavailable: result.slotUnavailable,
    }
  }

  redirect(
    `/book/done?ref=${encodeURIComponent(result.reference)}&token=${encodeURIComponent(result.confirmationToken)}`,
  )
}
