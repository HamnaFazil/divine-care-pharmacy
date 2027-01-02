import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  SERVICES_SELECT,
  getServices,
  queryActiveServices,
  type ServicesClient,
} from '../src/lib/services.ts'

const activeServices = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    slug: 'doctor-channeling',
    name: 'Doctor Channeling',
    description: 'Consult the visiting doctor.',
    duration_minutes: 15,
    mon_sat_open: '16:00:00',
    mon_sat_close: '20:00:00',
    sun_open: null,
    sun_close: null,
  },
  {
    id: '22222222-2222-4222-8222-222222222222',
    slug: 'blood-sugar',
    name: 'Blood Sugar Testing',
    description: null,
    duration_minutes: 5,
    mon_sat_open: '08:00:00',
    mon_sat_close: '21:00:00',
    sun_open: '08:00:00',
    sun_close: '12:00:00',
  },
]

type Recorded = {
  table?: string
  columns?: string
  eq?: [string, unknown]
  order?: [string, unknown]
}

function fakeClient(result: { data: unknown; error: unknown }): {
  client: ServicesClient
  calls: Recorded
} {
  const calls: Recorded = {}
  const client: ServicesClient = {
    from(table) {
      calls.table = table
      return {
        select(columns) {
          calls.columns = columns
          return {
            eq(column, value) {
              calls.eq = [column, value]
              return {
                order(columnName, options) {
                  calls.order = [columnName, options]
                  return Promise.resolve(result)
                },
              }
            },
          }
        },
      }
    },
  }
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

test('active services are requested with the public columns and sort order', async () => {
  const { client, calls } = fakeClient({ data: activeServices, error: null })

  const services = await queryActiveServices(client)

  assert.deepEqual(services, activeServices)
  assert.equal(calls.table, 'services')
  assert.equal(calls.columns, SERVICES_SELECT)
  assert.deepEqual(calls.eq, ['is_active', true])
  assert.deepEqual(calls.order, ['sort_order', { ascending: true }])
})

test('inactive services and extra columns are never requested', async () => {
  const { client, calls } = fakeClient({ data: [], error: null })

  await queryActiveServices(client)

  assert.equal(calls.columns?.includes('is_active'), false)
  assert.equal(calls.columns?.includes('sort_order'), false)
  assert.equal(calls.eq?.[1], true)
})

test(
  'a database error is logged and becomes an empty list',
  silenceErrors(async () => {
    const { client } = fakeClient({
      data: null,
      error: { code: '42P01', message: 'relation "public.services" does not exist' },
    })

    const services = await queryActiveServices(client)

    assert.deepEqual(services, [])
  }),
)

test('missing data becomes an empty list', async () => {
  const { client } = fakeClient({ data: null, error: null })

  assert.deepEqual(await queryActiveServices(client), [])
})

test('a non-array response becomes an empty list', async () => {
  const { client } = fakeClient({
    data: { unexpected: true },
    error: null,
  })

  assert.deepEqual(await queryActiveServices(client), [])
})

test(
  'a client that throws becomes an empty list',
  silenceErrors(async () => {
    const client = {
      from() {
        throw new Error('network down')
      },
    } as unknown as ServicesClient

    assert.deepEqual(await queryActiveServices(client), [])
  }),
)

test(
  'getServices fails closed when Supabase is not reachable from this runtime',
  silenceErrors(async () => {
    const services = await getServices()

    assert.deepEqual(services, [])
  }),
)
