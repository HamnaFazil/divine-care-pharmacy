import type { Metadata } from 'next'

import { AppointmentsView } from '@/components/appointments/AppointmentsView'
import { PageHeader } from '@/components/shell/PageHeader'
import {
  isAppointmentStatus,
  parseAppointmentFilters,
  type AppointmentItem,
} from '@/lib/appointments'
import { requireUser } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

// Next.js 16 Cache Components: requireUser() reads cookies(), which cannot be
// prerendered, so this page blocks on the server.
export const instant = false

export const metadata: Metadata = {
  title: 'Appointments | Divine Care Pharmacy',
}

type AppointmentRow = {
  id: string
  reference: string
  service_id: string
  appointment_date: string
  start_time: string
  customer_name: string
  customer_phone: string
  status: string
  services: { name: string } | { name: string }[] | null
}

type ServiceOption = { id: string; name: string }

const HEADER_DESCRIPTION = 'Review bookings and update their status.'

export default async function AppointmentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  await requireUser()

  const params = await searchParams
  const initialFilters = parseAppointmentFilters(params)

  const supabase = await createClient()
  const [appointmentsResult, servicesResult] = await Promise.all([
    supabase
      .from('appointments')
      .select(
        'id, reference, service_id, appointment_date, start_time, customer_name, customer_phone, status, services(name)',
      )
      .order('appointment_date', { ascending: true })
      .order('start_time', { ascending: true }),
    supabase.from('services').select('id, name').order('sort_order'),
  ])

  const header = (
    <PageHeader title="Appointments" description={HEADER_DESCRIPTION} />
  )

  if (appointmentsResult.error) {
    console.error(
      'AppointmentsPage: appointments query failed',
      appointmentsResult.error.code,
      appointmentsResult.error.message,
    )
    return (
      <>
        {header}
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          Could not load appointments. Reload the page to try again.
        </div>
      </>
    )
  }

  if (servicesResult.error) {
    console.error(
      'AppointmentsPage: services query failed',
      servicesResult.error.code,
      servicesResult.error.message,
    )
  }

  const rows = (appointmentsResult.data ?? []) as unknown as AppointmentRow[]

  const appointments: AppointmentItem[] = rows.map((row) => {
    const service = Array.isArray(row.services) ? row.services[0] : row.services
    return {
      id: row.id,
      reference: row.reference,
      customerName: row.customer_name,
      customerPhone: row.customer_phone,
      serviceId: row.service_id,
      serviceName: service?.name ?? 'Unavailable service',
      appointmentDate: row.appointment_date,
      startTime: row.start_time.slice(0, 5),
      status: isAppointmentStatus(row.status) ? row.status : 'pending',
    }
  })

  // Active services give the filter options. A service that is no longer
  // active can still appear on an old appointment, so add those names too.
  const serviceMap = new Map<string, string>()
  for (const service of (servicesResult.data ?? []) as ServiceOption[]) {
    serviceMap.set(service.id, service.name)
  }
  for (const appointment of appointments) {
    if (!serviceMap.has(appointment.serviceId)) {
      serviceMap.set(appointment.serviceId, appointment.serviceName)
    }
  }
  const services = [...serviceMap.entries()]
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name))

  return (
    <>
      {header}
      <AppointmentsView
        appointments={appointments}
        services={services}
        initialFilters={initialFilters}
      />
    </>
  )
}
