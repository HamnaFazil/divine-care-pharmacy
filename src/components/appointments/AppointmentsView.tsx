'use client'

import { useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'

import { updateAppointmentStatus } from '@/app/staff/appointments/actions'
import { ConfirmDialog } from '@/components/shell/ConfirmDialog'
import { EmptyState } from '@/components/shell/EmptyState'
import { StatusBadge } from '@/components/shell/StatusBadge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  allowedNextStatuses,
  applyBaseFilters,
  countByStatus,
  isAppointmentStatus,
  STATUS_LABELS,
  STATUS_TABS,
  type AppointmentFilters,
  type AppointmentItem,
  type AppointmentStatus,
} from '@/lib/appointments'
import { formatDate, formatTime } from '@/lib/format'

type ServiceOption = { id: string; name: string }

type PendingAction = {
  appointment: AppointmentItem
  nextStatus: AppointmentStatus
}

type Feedback = {
  kind: 'success' | 'error'
  message: string
}

function actionLabel(nextStatus: AppointmentStatus): string {
  if (nextStatus === 'confirmed') return 'Confirm'
  if (nextStatus === 'completed') return 'Complete'
  if (nextStatus === 'cancelled') return 'Cancel'
  return 'Update'
}

function dialogTitle(nextStatus: AppointmentStatus): string {
  if (nextStatus === 'confirmed') return 'Confirm appointment'
  if (nextStatus === 'completed') return 'Mark as completed'
  if (nextStatus === 'cancelled') return 'Cancel appointment'
  return 'Update appointment'
}

function dialogMessage(
  appointment: AppointmentItem,
  nextStatus: AppointmentStatus,
): string {
  const when = `${formatDate(appointment.appointmentDate)} at ${formatTime(appointment.startTime)}`
  const who = appointment.customerName
  if (nextStatus === 'confirmed') {
    return `Confirm the appointment for ${who} on ${when}?`
  }
  if (nextStatus === 'completed') {
    return `Mark the appointment for ${who} on ${when} as completed?`
  }
  if (nextStatus === 'cancelled') {
    return `Cancel the appointment for ${who} on ${when}? The time will become free for new bookings.`
  }
  return `Update the appointment for ${who} on ${when}?`
}

function RowActions({
  appointment,
  onAction,
}: {
  appointment: AppointmentItem
  onAction: (appointment: AppointmentItem, nextStatus: AppointmentStatus) => void
}) {
  const statuses = allowedNextStatuses(appointment.status)
  if (statuses.length === 0) return null

  return (
    <div className="flex flex-wrap gap-2">
      {statuses.map((nextStatus) => (
        <Button
          key={nextStatus}
          type="button"
          size="sm"
          variant={nextStatus === 'cancelled' ? 'destructive' : 'default'}
          onClick={() => onAction(appointment, nextStatus)}
        >
          {actionLabel(nextStatus)}
        </Button>
      ))}
    </div>
  )
}

export function AppointmentsView({
  appointments,
  services,
  initialFilters,
}: {
  appointments: AppointmentItem[]
  services: ServiceOption[]
  initialFilters: AppointmentFilters
}) {
  const router = useRouter()
  const [statusTab, setStatusTab] = useState(initialFilters.status)
  const [search, setSearch] = useState(initialFilters.search)
  const [date, setDate] = useState(initialFilters.date)
  const [serviceId, setServiceId] = useState(initialFilters.serviceId)
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null)
  const [feedback, setFeedback] = useState<Feedback | null>(null)

  const baseFiltered = useMemo(
    () => applyBaseFilters(appointments, { search, date, serviceId }),
    [appointments, search, date, serviceId],
  )
  const counts = useMemo(() => countByStatus(baseFiltered), [baseFiltered])
  const visible = useMemo(
    () =>
      statusTab === 'all'
        ? baseFiltered
        : baseFiltered.filter((item) => item.status === statusTab),
    [baseFiltered, statusTab],
  )

  const filtersActive =
    search.trim() !== '' ||
    date !== '' ||
    serviceId !== '' ||
    statusTab !== 'all'

  function clearFilters() {
    setStatusTab('all')
    setSearch('')
    setDate('')
    setServiceId('')
  }

  function openAction(appointment: AppointmentItem, nextStatus: AppointmentStatus) {
    setFeedback(null)
    setPendingAction({ appointment, nextStatus })
  }

  async function handleConfirm() {
    if (!pendingAction) return
    const { appointment, nextStatus } = pendingAction
    const result = await updateAppointmentStatus(appointment.id, nextStatus)

    if (!result.ok) {
      setFeedback({ kind: 'error', message: result.error })
      // Keep the dialog open so the staff member can read the error.
      throw new Error(result.error)
    }

    setFeedback({
      kind: 'success',
      message: `Appointment for ${appointment.customerName} is now ${STATUS_LABELS[nextStatus]}.`,
    })
    router.refresh()
  }

  return (
    <div className="flex flex-col gap-4">
      <Tabs
        value={statusTab}
        onValueChange={(value) =>
          setStatusTab(isAppointmentStatus(value) ? value : 'all')
        }
      >
        <div className="overflow-x-auto pb-1">
          <TabsList className="w-max">
            {STATUS_TABS.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value}>
                <span>{tab.label}</span>
                <span className="rounded-full bg-white px-1.5 text-xs font-medium text-slate-600">
                  {counts[tab.value]}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
      </Tabs>

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <Input
          type="search"
          aria-label="Search by customer name or phone"
          placeholder="Search name or phone"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="sm:w-64"
        />
        <Input
          type="date"
          aria-label="Filter by appointment date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
          className="sm:w-44"
        />
        <Select
          value={serviceId || 'all'}
          onValueChange={(value) =>
            setServiceId(typeof value === 'string' && value !== 'all' ? value : '')
          }
        >
          <SelectTrigger aria-label="Filter by service" className="w-full sm:w-48">
            <SelectValue placeholder="All services" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All services</SelectItem>
            {services.map((service) => (
              <SelectItem key={service.id} value={service.id}>
                {service.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {filtersActive ? (
          <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
            Clear filters
          </Button>
        ) : null}
      </div>

      {feedback ? (
        <div
          role={feedback.kind === 'error' ? 'alert' : 'status'}
          className={
            feedback.kind === 'error'
              ? 'rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800'
              : 'rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800'
          }
        >
          {feedback.message}
        </div>
      ) : null}

      {appointments.length === 0 ? (
        <EmptyState message="No appointments yet. New bookings will appear here." />
      ) : visible.length === 0 ? (
        <EmptyState
          message="No appointments match these filters."
          action={
            <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
              Clear filters
            </Button>
          }
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-xl border bg-white md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Service</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((appointment) => {
                  const hasActions =
                    allowedNextStatuses(appointment.status).length > 0
                  return (
                    <TableRow key={appointment.id}>
                      <TableCell>
                        <div className="font-medium text-slate-900">
                          {appointment.customerName}
                        </div>
                        <div className="text-xs text-slate-500">
                          {appointment.reference}
                        </div>
                      </TableCell>
                      <TableCell>{appointment.customerPhone}</TableCell>
                      <TableCell>{appointment.serviceName}</TableCell>
                      <TableCell>
                        {formatDate(appointment.appointmentDate)}
                      </TableCell>
                      <TableCell>{formatTime(appointment.startTime)}</TableCell>
                      <TableCell>
                        <StatusBadge
                          kind="appointment"
                          status={appointment.status}
                        />
                      </TableCell>
                      <TableCell>
                        {hasActions ? (
                          <RowActions
                            appointment={appointment}
                            onAction={openAction}
                          />
                        ) : (
                          <span className="text-xs text-slate-400">
                            No actions
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>

          <ul className="flex flex-col gap-3 md:hidden">
            {visible.map((appointment) => {
              const hasActions =
                allowedNextStatuses(appointment.status).length > 0
              return (
                <li
                  key={appointment.id}
                  className="rounded-xl border bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900">
                        {appointment.customerName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {appointment.reference}
                      </p>
                    </div>
                    <StatusBadge
                      kind="appointment"
                      status={appointment.status}
                    />
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
                    <div className="min-w-0">
                      <dt className="text-xs text-slate-500">Phone</dt>
                      <dd className="break-words">{appointment.customerPhone}</dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-xs text-slate-500">Service</dt>
                      <dd className="break-words">{appointment.serviceName}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">Date</dt>
                      <dd>{formatDate(appointment.appointmentDate)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">Time</dt>
                      <dd>{formatTime(appointment.startTime)}</dd>
                    </div>
                  </dl>
                  {hasActions ? (
                    <div className="mt-4 border-t pt-3">
                      <RowActions
                        appointment={appointment}
                        onAction={openAction}
                      />
                    </div>
                  ) : null}
                </li>
              )
            })}
          </ul>
        </>
      )}

      <ConfirmDialog
        open={pendingAction !== null}
        onOpenChange={(open) => {
          if (!open) setPendingAction(null)
        }}
        title={
          pendingAction ? dialogTitle(pendingAction.nextStatus) : 'Update'
        }
        message={
          pendingAction
            ? dialogMessage(pendingAction.appointment, pendingAction.nextStatus)
            : ''
        }
        confirmLabel={
          pendingAction ? actionLabel(pendingAction.nextStatus) : 'Confirm'
        }
        destructive={pendingAction?.nextStatus === 'cancelled'}
        onConfirm={handleConfirm}
      />
    </div>
  )
}
