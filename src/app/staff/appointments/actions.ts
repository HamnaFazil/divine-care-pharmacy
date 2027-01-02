'use server'

import { revalidatePath } from 'next/cache'

import {
  canTransition,
  isAppointmentStatus,
  type AppointmentStatus,
} from '@/lib/appointments'
import { requireUser } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export type UpdateAppointmentStatusResult =
  | { ok: true; status: AppointmentStatus }
  | { ok: false; error: string }

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const GENERIC_ERROR = 'Could not update the appointment. Please try again.'

/**
 * Changes one appointment's status. The signed-in staff user is checked on
 * the server, the transition table is enforced here, and the database update
 * runs through the authenticated client so the existing RLS policies apply.
 */
export async function updateAppointmentStatus(
  appointmentId: string,
  nextStatus: string,
): Promise<UpdateAppointmentStatusResult> {
  const user = await requireUser()

  if (!UUID_PATTERN.test(appointmentId) || !isAppointmentStatus(nextStatus)) {
    return { ok: false, error: 'Invalid status request.' }
  }

  const supabase = await createClient()

  const { data: current, error: readError } = await supabase
    .from('appointments')
    .select('id, status')
    .eq('id', appointmentId)
    .maybeSingle()

  if (readError) {
    console.error(
      'updateAppointmentStatus: read failed',
      readError.code,
      readError.message,
    )
    return { ok: false, error: GENERIC_ERROR }
  }

  if (!current) {
    return {
      ok: false,
      error: 'This appointment is not available. Reload the page and try again.',
    }
  }

  const currentStatus: unknown = current.status
  if (
    !isAppointmentStatus(currentStatus) ||
    !canTransition(currentStatus, nextStatus)
  ) {
    return { ok: false, error: 'This status change is not allowed.' }
  }

  const { data: updated, error: updateError } = await supabase
    .from('appointments')
    .update({ status: nextStatus, updated_by: user.id })
    .eq('id', appointmentId)
    .eq('status', currentStatus)
    .select('id, status')
    .maybeSingle()

  if (updateError) {
    console.error(
      'updateAppointmentStatus: update failed',
      updateError.code,
      updateError.message,
    )
    if (updateError.code === '23505') {
      return {
        ok: false,
        error:
          'Another active appointment overlaps this time. This appointment cannot be confirmed.',
      }
    }
    return { ok: false, error: GENERIC_ERROR }
  }

  if (!updated) {
    return {
      ok: false,
      error:
        'This appointment was changed by someone else. Reload the page and try again.',
    }
  }

  revalidatePath('/staff/appointments')
  return { ok: true, status: nextStatus }
}
