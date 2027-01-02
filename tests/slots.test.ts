import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  BLOCKING_STATUSES,
  BOOKED_TIMES_SELECT,
  SERVICE_SLOTS_SELECT,
  getDaySlots,
  queryDaySlots,
  type SlotsClient,
} from '../src/lib/slots.ts'

const SERVICE_ID = '11111111-1111-4111-8111-111111111111'
const DATE = '2027-01-05'
// Monday 4 January 2027, 09:00 in Asia/Colombo (UTC+05:30).
const NOW = new Date('2027-01-04T03:30:00.000Z')

const activeService = {
  duration_minutes: 30,
  mon_sat_open: '09:00:00',
  mon_sat_close: '11:00:00',
  sun_open: null,
  sun_close: null,
}

const allTimes = ['09:00', '09:30', '10:00', '10:30']

type Recorded = {
  serviceSelect?: string
  appointmentSelect?: string
  serviceFilters: [string, unknown][]
  appointmentFilters: [string, unknown][]
  statusFilter?: [string, readonly string[]]
  appointmentQueries: number
}

function fakeClient(options: {
  service?: Record<string, unknown> | null
  serviceActive?: boolean
  serviceError?: unknown
  bookings?: Array<Record<string, unknown>>
  bookingsError?: unknown
}): { client: SlotsClient; calls: Recorded } {
  const {
    service = activeService,
    serviceActive = true,
    serviceError = null,
    bookings = [],
    bookingsError = null,
  } = options

  const calls: Recorded = {
    serviceFilters: [],
    appointmentFilters: [],
    appointmentQueries: 0,
  }

  const client = {
    from(table: string) {
      if (table === 'services') {
        return {
          select(columns: string) {
            calls.serviceSelect = columns
            const filters: Record<string, unknown> = {}
            const query = {
              eq(column: string, value: unknown) {
                calls.serviceFilters.push([column, value])
                filters[column] = value
                return query
              },
              async maybeSingle() {
                if (serviceError) return { data: null, error: serviceError }
                if (filters.is_active === true && !serviceActive) {
                  return { data: null, error: null }
                }
                return { data: service, error: null }
              },
            }
            return query
          },
        }
      }

      if (table === 'appointments') {
        return {
          select(columns: string) {
            calls.appointmentSelect = columns
            const query = {
              eq(column: string, value: unknown) {
                calls.appointmentFilters.push([column, value])
                return query
              },
              in(column: string, values: readonly string[]) {
                calls.appointmentQueries += 1
                calls.statusFilter = [column, values]
                return Promise.resolve({
                  data: bookingsError ? null : bookings,
                  error: bookingsError,
                })
              },
            }
            return query
          },
        }
      }

      throw new Error(`unexpected table: ${table}`)
    },
  } as unknown as SlotsClient

  return { client, calls }
}

function silenceErrors(run: () => Promise<void>) {
  return async () => {
    const original = console.error
    console.error = () => {}
    try {
      await run()
    } finally {
      console.error = original
    }
  }
}

test('an active service with no bookings returns every slot as available', async () => {
  const { client, calls } = fakeClient({ bookings: [] })

  const slots = await queryDaySlots(client, SERVICE_ID, DATE, NOW)

  assert.deepEqual(slots, allTimes.map((time) => ({ time, available: true })))
  assert.equal(calls.appointmentQueries, 1)
})

test('pending bookings mark their slots as unavailable', async () => {
  const { client } = fakeClient({
    bookings: [{ start_time: '09:30:00' }],
  })

  const slots = await queryDaySlots(client, SERVICE_ID, DATE, NOW)

  assert.deepEqual(
    slots.filter((slot) => !slot.available).map((slot) => slot.time),
    ['09:30'],
  )
})

test('confirmed bookings mark their slots as unavailable', async () => {
  const { client } = fakeClient({
    bookings: [{ start_time: '10:00:00' }, { start_time: '10:30:00' }],
  })

  const slots = await queryDaySlots(client, SERVICE_ID, DATE, NOW)

  assert.deepEqual(
    slots.filter((slot) => !slot.available).map((slot) => slot.time),
    ['10:00', '10:30'],
  )
})

test('an inactive service returns an empty slot list without reading appointments', async () => {
  const { client, calls } = fakeClient({ serviceActive: false })

  const slots = await queryDaySlots(client, SERVICE_ID, DATE, NOW)

  assert.deepEqual(slots, [])
  assert.equal(calls.appointmentQueries, 0)
})

test('a missing service returns an empty slot list without reading appointments', async () => {
  const { client, calls } = fakeClient({ service: null })

  const slots = await queryDaySlots(client, SERVICE_ID, DATE, NOW)

  assert.deepEqual(slots, [])
  assert.equal(calls.appointmentQueries, 0)
})

test(
  'a service query error throws a controlled error instead of an empty list',
  silenceErrors(async () => {
    const { client, calls } = fakeClient({
      serviceError: { code: '08006', message: 'connection failure' },
    })

    await assert.rejects(
      queryDaySlots(client, SERVICE_ID, DATE, NOW),
      (error: Error) => {
        assert.equal(error.message, 'Could not load service')
        assert.equal(error.message.includes('connection'), false)
        return true
      },
    )
    assert.equal(calls.appointmentQueries, 0)
  }),
)

test(
  'an appointment query error throws a controlled error instead of an empty list',
  silenceErrors(async () => {
    const { client } = fakeClient({
      bookingsError: { code: '42P01', message: 'relation does not exist' },
    })

    await assert.rejects(
      queryDaySlots(client, SERVICE_ID, DATE, NOW),
      (error: Error) => {
        assert.equal(error.message, 'Could not load booked times')
        assert.equal(error.message.includes('relation'), false)
        return true
      },
    )
  }),
)

test('only the required service and booking columns are requested', async () => {
  const { client, calls } = fakeClient({ bookings: [] })

  await queryDaySlots(client, SERVICE_ID, DATE, NOW)

  assert.equal(calls.serviceSelect, SERVICE_SLOTS_SELECT)
  assert.equal(
    calls.serviceSelect,
    'duration_minutes, mon_sat_open, mon_sat_close, sun_open, sun_close',
  )
  assert.deepEqual(calls.serviceFilters, [
    ['id', SERVICE_ID],
    ['is_active', true],
  ])
  assert.equal(calls.appointmentSelect, BOOKED_TIMES_SELECT)
  assert.equal(calls.appointmentSelect, 'start_time')
  assert.deepEqual(calls.appointmentFilters, [
    ['service_id', SERVICE_ID],
    ['appointment_date', DATE],
  ])
  assert.deepEqual(calls.statusFilter, ['status', BLOCKING_STATUSES])
  assert.deepEqual(calls.statusFilter, ['status', ['pending', 'confirmed']])
})

test('customer information is never returned', async () => {
  const { client } = fakeClient({
    bookings: [
      {
        start_time: '09:30:00',
        customer_name: 'Private Customer',
        customer_phone: '+94771234567',
        customer_email: 'private@example.com',
        notes: 'private note',
      },
    ],
  })

  const slots = await queryDaySlots(client, SERVICE_ID, DATE, NOW)
  const text = JSON.stringify(slots)

  for (const slot of slots) {
    assert.deepEqual(Object.keys(slot).sort(), ['available', 'time'])
  }
  assert.equal(text.includes('Private Customer'), false)
  assert.equal(text.includes('+94771234567'), false)
  assert.equal(text.includes('private@example.com'), false)
  assert.equal(text.includes('private note'), false)
  assert.deepEqual(
    slots.find((slot) => slot.time === '09:30'),
    { time: '09:30', available: false },
  )
})

test('invalid input returns an empty list before any database access', async () => {
  assert.deepEqual(await getDaySlots('not-a-uuid', DATE), [])
  assert.deepEqual(await getDaySlots(SERVICE_ID, '2027-02-30'), [])
  assert.deepEqual(await getDaySlots(SERVICE_ID, '2020-01-01'), [])
  assert.deepEqual(await getDaySlots(SERVICE_ID, '2099-01-01'), [])
})
