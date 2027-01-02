import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  allowedNextStatuses,
  canTransition,
  countByStatus,
  filterAppointments,
  parseAppointmentFilters,
  phoneMatches,
  type AppointmentItem,
  type AppointmentStatus,
} from '../src/lib/appointments.ts'

const STATUSES: AppointmentStatus[] = [
  'pending',
  'confirmed',
  'completed',
  'cancelled',
]

test('only the allowed status transitions pass', () => {
  const allowed: [AppointmentStatus, AppointmentStatus][] = [
    ['pending', 'confirmed'],
    ['pending', 'cancelled'],
    ['confirmed', 'completed'],
    ['confirmed', 'cancelled'],
  ]

  for (const from of STATUSES) {
    for (const to of STATUSES) {
      const expected = allowed.some(([a, b]) => a === from && b === to)
      assert.equal(
        canTransition(from, to),
        expected,
        `${from} -> ${to} should be ${expected ? 'allowed' : 'blocked'}`,
      )
    }
  }

  assert.deepEqual(allowedNextStatuses('completed'), [])
  assert.deepEqual(allowedNextStatuses('cancelled'), [])
})

test('URL search params are validated into safe filters', () => {
  const filters = parseAppointmentFilters({
    status: 'pending',
    q: '  Amal  ',
    date: '2027-01-05',
    service: 'not-a-uuid',
  })

  assert.deepEqual(filters, {
    status: 'pending',
    search: 'Amal',
    date: '2027-01-05',
    serviceId: '',
  })

  const fallback = parseAppointmentFilters({
    status: 'unknown',
    date: 'tomorrow',
  })
  assert.equal(fallback.status, 'all')
  assert.equal(fallback.date, '')
})

test('phone search matches local and international formats', () => {
  assert.equal(phoneMatches('+94773254201', '0773254201'), true)
  assert.equal(phoneMatches('+94773254201', '077'), true)
  assert.equal(phoneMatches('+94773254201', '3254201'), true)
  assert.equal(phoneMatches('+94773254201', '0119999999'), false)
})

const items: AppointmentItem[] = [
  {
    id: '1',
    reference: 'DC-0001',
    customerName: 'Amal Perera',
    customerPhone: '+94773254201',
    serviceId: 'svc-1',
    serviceName: 'Blood Pressure Check',
    appointmentDate: '2027-01-05',
    startTime: '09:00',
    status: 'pending',
  },
  {
    id: '2',
    reference: 'DC-0002',
    customerName: 'Nimal Silva',
    customerPhone: '+94771234567',
    serviceId: 'svc-2',
    serviceName: 'Blood Sugar Test',
    appointmentDate: '2027-01-06',
    startTime: '10:30',
    status: 'confirmed',
  },
  {
    id: '3',
    reference: 'DC-0003',
    customerName: 'Amal Fernando',
    customerPhone: '+94770001122',
    serviceId: 'svc-1',
    serviceName: 'Blood Pressure Check',
    appointmentDate: '2027-01-05',
    startTime: '11:00',
    status: 'completed',
  },
]

test('filters work by status, name, phone, date and service', () => {
  const base = { search: '', date: '', serviceId: '' }

  assert.deepEqual(
    filterAppointments(items, { ...base, status: 'pending' }).map((i) => i.id),
    ['1'],
  )
  assert.deepEqual(
    filterAppointments(items, { ...base, search: 'amal', status: 'all' }).map(
      (i) => i.id,
    ),
    ['1', '3'],
  )
  assert.deepEqual(
    filterAppointments(items, {
      ...base,
      search: '077 325',
      status: 'all',
    }).map((i) => i.id),
    ['1'],
  )
  assert.deepEqual(
    filterAppointments(items, {
      ...base,
      date: '2027-01-05',
      status: 'all',
    }).map((i) => i.id),
    ['1', '3'],
  )
  assert.deepEqual(
    filterAppointments(items, {
      ...base,
      serviceId: 'svc-2',
      status: 'all',
    }).map((i) => i.id),
    ['2'],
  )
})

test('status counts are accurate', () => {
  assert.deepEqual(countByStatus(items), {
    all: 3,
    pending: 1,
    confirmed: 1,
    completed: 1,
    cancelled: 0,
  })
})
