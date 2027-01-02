'use server'

import { redirect } from 'next/navigation'
import { createAppointment } from '@/lib/booking'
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
