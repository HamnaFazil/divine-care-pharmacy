import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  CONFIRMATION_SELECT,
  createAppointment,
  generateConfirmationToken,
  getBookingConfirmation,
  hashConfirmationToken,
  insertAppointment,
  isValidConfirmationTokenHash,
  queryBookingConfirmation,
  type BookingClient,
  type ConfirmationClient,
  type NewAppointmentRow,
} from '../src/lib/booking.ts'
import { currentColomboDate } from '../src/lib/slots.ts'

const SERVICE_ID = '11111111-1111-4111-8111-111111111111'
const REFERENCE = 'DC-0007'

function addDays(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number)
  const target = new Date(Date.UTC(year, month - 1, day + days))
  return `${target.getUTCFullYear()}-${String(target.getUTCMonth() + 1).padStart(2, '0')}-${String(target.getUTCDate()).padStart(2, '0')}`
}

// Tomorrow in Asia/Colombo, so the booking is always inside the 30-day window.
const DATE = addDays(currentColomboDate(), 1)
const TIME = '10:00'

const validInput = {
  serviceId: SERVICE_ID,
  date: DATE,
  time: TIME,
  name: 'Nimal Perera',
  phone: '077 325 4201',
  email: '',
  notes: '',
  website: '',
}

const availableSlot = [{ time: TIME, available: true }]

type Recorded = {
  table?: string
  row?: NewAppointmentRow
  select?: string
  inserted: boolean
}

function fakeInsertClient(result: {
  data?: unknown
  error?: unknown
  throws?: unknown
}): { client: BookingClient; calls: Recorded } {
  const calls: Recorded = { inserted: false }
  const client = {
    from(table: string) {
      calls.table = table
      return {
        insert(row: NewAppointmentRow) {
          calls.row = row
          calls.inserted = true
          return {
            select(columns: string) {
              calls.select = columns
              return {
                async single() {
                  if (result.throws) throw result.throws
                  return {
                    data: result.data ?? null,
                    error: result.error ?? null,
                  }
                },
              }
            },
          }
        },
      }
    },
  } as unknown as BookingClient
  return { client, calls }
}

type ConfirmationCalls = {
  table?: string
  select?: string
  filters: [string, string][]
  queries: number
}

function fakeConfirmationClient(result: {
  data?: unknown
  error?: unknown
}): { client: ConfirmationClient; calls: ConfirmationCalls } {
  const calls: ConfirmationCalls = { filters: [], queries: 0 }
  const client = {
    from(table: string) {
      calls.table = table
      return {
        select(columns: string) {
          calls.select = columns
          const query = {
            eq(column: string, value: string) {
              calls.filters.push([column, value])
              return query
            },
            async maybeSingle() {
              calls.queries += 1
              return {
                data: result.data ?? null,
                error: result.error ?? null,
              }
            },
          }
          return query
        },
      }
    },
  } as unknown as ConfirmationClient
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

const confirmationRow = {
  reference: REFERENCE,
  appointment_date: DATE,
  start_time: '10:00:00',
  status: 'pending',
  services: { name: 'Blood Pressure Check' },
  customer_name: 'Private Customer',
  customer_phone: '+94771234567',
  customer_email: 'private@example.com',
  notes: 'private note',
  confirmation_token_hash: 'a'.repeat(64),
}

test('confirmation tokens are random, 32 bytes and URL safe', () => {
  const tokens = new Set<string>()
  for (let i = 0; i < 50; i += 1) {
    const token = generateConfirmationToken()
    assert.match(token, /^[A-Za-z0-9_-]{43}$/)
    tokens.add(token)
  }
  assert.equal(tokens.size, 50)
})

test('confirmation token hashing is stable SHA-256 lowercase hex', () => {
  const token = generateConfirmationToken()
  const hash = hashConfirmationToken(token)

  assert.match(hash, /^[0-9a-f]{64}$/)
  assert.equal(hashConfirmationToken(token), hash)
  assert.notEqual(hashConfirmationToken(token + 'x'), hash)
  assert.equal(hash.includes(token), false)
})

test('a valid request inserts one pending appointment with only the token hash and returns the original token', async () => {
  const { client, calls } = fakeInsertClient({ data: { reference: REFERENCE } })
  let insertedRow: NewAppointmentRow | undefined

  const result = await createAppointment(validInput, {
    getSlots: async () => availableSlot,
    insert: async (row) => {
      insertedRow = row
      return insertAppointment(client, row)
    },
  })

  assert.equal(result.ok, true)
  if (!result.ok) return
  assert.equal(result.reference, REFERENCE)
  assert.match(result.confirmationToken, /^[A-Za-z0-9_-]{43}$/)
  assert.deepEqual(Object.keys(result).sort(), [
    'confirmationToken',
    'ok',
    'reference',
  ])

  assert.deepEqual(insertedRow, {
    service_id: SERVICE_ID,
    appointment_date: DATE,
    start_time: TIME,
    customer_name: 'Nimal Perera',
    customer_phone: '0773254201',
    customer_email: null,
    notes: null,
    status: 'pending',
    confirmation_token_hash: hashConfirmationToken(result.confirmationToken),
  })
  // The raw token is never stored in the row.
  const rowText = JSON.stringify(insertedRow)
  assert.equal(rowText.includes(result.confirmationToken), false)
  assert.equal(calls.table, 'appointments')
  assert.equal(calls.select, 'reference')
  assert.equal(calls.inserted, true)
})

test('invalid input is rejected on the server before any database call', async () => {
  let slotsCalled = false
  let insertCalled = false
  const deps = {
    getSlots: async () => {
      slotsCalled = true
      return availableSlot
    },
    insert: async () => {
      insertCalled = true
      return { ok: true as const, reference: 'DC-0001' }
    },
  }

  const cases = [
    { ...validInput, serviceId: 'not-a-uuid' },
    { ...validInput, date: '2027-02-30' },
    { ...validInput, date: '2020-01-01' },
    { ...validInput, time: '25:00' },
    { ...validInput, name: 'A' },
    { ...validInput, phone: '12345' },
    { ...validInput, email: 'not-an-email' },
    { ...validInput, email: `${'a'.repeat(250)}@example.com` },
    { ...validInput, notes: 'x'.repeat(301) },
    { ...validInput, website: 'spam.example' },
  ]

  for (const input of cases) {
    const result = await createAppointment(input, deps)
    assert.equal(result.ok, false)
    if (!result.ok) {
      assert.equal(result.error.length > 0, true)
    }
  }

  assert.equal(slotsCalled, false)
  assert.equal(insertCalled, false)
})

test('an inactive service or a day with no slots is rejected before insertion', async () => {
  let insertCalled = false
  const result = await createAppointment(validInput, {
    getSlots: async () => [],
    insert: async () => {
      insertCalled = true
      return { ok: true as const, reference: 'DC-0001' }
    },
  })

  assert.equal(result.ok, false)
  if (!result.ok) {
    assert.equal(result.slotUnavailable, true)
    assert.equal(result.error.includes('choose another date'), true)
  }
  assert.equal(insertCalled, false)
})

test('an unavailable time is rejected before insertion', async () => {
  let insertCalled = false
  const result = await createAppointment(validInput, {
    getSlots: async () => [
      { time: TIME, available: false },
      { time: '10:30', available: true },
    ],
    insert: async () => {
      insertCalled = true
      return { ok: true as const, reference: 'DC-0001' }
    },
  })

  assert.equal(result.ok, false)
  if (!result.ok) {
    assert.equal(result.slotUnavailable, true)
    assert.equal(result.error.includes('no longer available'), true)
  }
  assert.equal(insertCalled, false)
})

test('a time that is not in the service slots is rejected before insertion', async () => {
  let insertCalled = false
  const result = await createAppointment(
    { ...validInput, time: '19:00' },
    {
      getSlots: async () => availableSlot,
      insert: async () => {
        insertCalled = true
        return { ok: true as const, reference: 'DC-0001' }
      },
    },
  )

  assert.equal(result.ok, false)
  if (!result.ok) {
    assert.equal(result.slotUnavailable, true)
  }
  assert.equal(insertCalled, false)
})

test(
  'a duplicate booking error 23505 returns a clear time-unavailable result',
  silenceErrors(async () => {
    const { client } = fakeInsertClient({
      error: {
        code: '23505',
        message:
          'duplicate key value violates unique constraint "appointments_one_active_per_slot"',
      },
    })

    const result = await createAppointment(validInput, {
      getSlots: async () => availableSlot,
      insert: (row) => insertAppointment(client, row),
    })

    assert.equal(result.ok, false)
    if (!result.ok) {
      assert.equal(result.slotUnavailable, true)
      assert.equal(result.error.includes('just booked'), true)
      assert.equal(result.error.includes('23505'), false)
      assert.equal(result.error.includes('constraint'), false)
      assert.equal(result.error.includes('appointments_one_active_per_slot'), false)
    }
  }),
)

test(
  'other database insertion errors return a generic message without details',
  silenceErrors(async () => {
    const { client } = fakeInsertClient({
      error: {
        code: '23503',
        message:
          'insert or update on table "appointments" violates foreign key constraint',
        details: 'Key (service_id)=(private) is not present',
      },
    })

    const result = await createAppointment(validInput, {
      getSlots: async () => availableSlot,
      insert: (row) => insertAppointment(client, row),
    })

    assert.equal(result.ok, false)
    if (!result.ok) {
      assert.equal(
        result.error,
        'Could not save your appointment. Please try again.',
      )
      assert.equal(result.error.includes('23503'), false)
      assert.equal(result.error.includes('foreign key'), false)
      assert.equal(result.slotUnavailable, undefined)
    }
  }),
)

test(
  'no customer information appears in error responses',
  silenceErrors(async () => {
    const { client } = fakeInsertClient({
      error: {
        code: 'XX000',
        message:
          'failed for Nimal Perera +94773254201 private@example.com private note',
      },
    })

    const result = await createAppointment(
      { ...validInput, email: 'private@example.com', notes: 'private note' },
      {
        getSlots: async () => availableSlot,
        insert: (row) => insertAppointment(client, row),
      },
    )

    assert.equal(result.ok, false)
    const text = JSON.stringify(result)
    for (const secret of [
      'Nimal Perera',
      '077 325 4201',
      '+94773254201',
      'private@example.com',
      'private note',
      'failed for',
    ]) {
      assert.equal(text.includes(secret), false)
    }
  }),
)

test(
  'a throwing database client returns a generic error without details',
  silenceErrors(async () => {
    const { client } = fakeInsertClient({
      throws: new Error('connection refused for password=secret'),
    })

    const result = await createAppointment(validInput, {
      getSlots: async () => availableSlot,
      insert: (row) => insertAppointment(client, row),
    })

    assert.deepEqual(result, {
      ok: false,
      error: 'Could not save your appointment. Please try again.',
    })
    assert.equal(JSON.stringify(result).includes('secret'), false)
  }),
)

test(
  'a slot lookup failure returns a generic error and does not insert',
  silenceErrors(async () => {
    let insertCalled = false
    const result = await createAppointment(validInput, {
      getSlots: async () => {
        throw new Error('database down')
      },
      insert: async () => {
        insertCalled = true
        return { ok: true as const, reference: 'DC-0001' }
      },
    })

    assert.deepEqual(result, {
      ok: false,
      error: 'Could not save your appointment. Please try again.',
    })
    assert.equal(insertCalled, false)
  }),
)

test('a valid 64-character lowercase hex hash allows the normal booking flow', async () => {
  const token = generateConfirmationToken()
  const hash = hashConfirmationToken(token)
  assert.equal(isValidConfirmationTokenHash(hash), true)

  const { client, calls } = fakeInsertClient({ data: { reference: REFERENCE } })
  const result = await insertAppointment(client, {
    service_id: SERVICE_ID,
    appointment_date: DATE,
    start_time: TIME,
    customer_name: 'Nimal Perera',
    customer_phone: '0773254201',
    customer_email: null,
    notes: null,
    status: 'pending',
    confirmation_token_hash: hash,
  })

  assert.deepEqual(result, { ok: true, reference: REFERENCE })
  assert.equal(calls.inserted, true)
  assert.equal(calls.row?.confirmation_token_hash, hash)
})

test(
  'an invalid token hash prevents database insertion and hides the hash',
  silenceErrors(async () => {
    const badHashes = [
      'A'.repeat(64),
      'a'.repeat(63),
      'a'.repeat(65),
      'g'.repeat(64),
      'not-a-hash',
      '',
    ]

    for (const badHash of badHashes) {
      const { client, calls } = fakeInsertClient({
        data: { reference: REFERENCE },
      })
      const result = await insertAppointment(client, {
        service_id: SERVICE_ID,
        appointment_date: DATE,
        start_time: TIME,
        customer_name: 'Nimal Perera',
        customer_phone: '0773254201',
        customer_email: null,
        notes: null,
        status: 'pending',
        confirmation_token_hash: badHash,
      })

      assert.deepEqual(result, {
        ok: false,
        error: 'Could not save your appointment. Please try again.',
      })
      assert.equal(calls.inserted, false)
      assert.equal(calls.table, undefined)
      const text = JSON.stringify(result)
      if (badHash.length > 0) {
        assert.equal(text.includes(badHash), false)
      }
      assert.equal(text.includes('confirmation_token_hash'), false)
    }
  }),
)

test(
  'a missing token hash prevents database insertion and returns a safe error',
  silenceErrors(async () => {
    const { client, calls } = fakeInsertClient({ data: { reference: REFERENCE } })
    const row = {
      service_id: SERVICE_ID,
      appointment_date: DATE,
      start_time: TIME,
      customer_name: 'Nimal Perera',
      customer_phone: '0773254201',
      customer_email: null,
      notes: null,
      status: 'pending',
    } as unknown as NewAppointmentRow

    const result = await insertAppointment(client, row)

    assert.deepEqual(result, {
      ok: false,
      error: 'Could not save your appointment. Please try again.',
    })
    assert.equal(calls.inserted, false)
    const text = JSON.stringify(result)
    assert.equal(text.includes('confirmation_token_hash'), false)
    assert.equal(text.includes('confirmationToken'), false)
  }),
)

test('token hash validation accepts only 64 lowercase hex characters', () => {
  assert.equal(isValidConfirmationTokenHash('a'.repeat(64)), true)
  assert.equal(isValidConfirmationTokenHash('0123456789abcdef'.repeat(4)), true)
  assert.equal(isValidConfirmationTokenHash('A'.repeat(64)), false)
  assert.equal(isValidConfirmationTokenHash('a'.repeat(63)), false)
  assert.equal(isValidConfirmationTokenHash('a'.repeat(65)), false)
  assert.equal(isValidConfirmationTokenHash('g'.repeat(64)), false)
  assert.equal(isValidConfirmationTokenHash(''), false)
  assert.equal(isValidConfirmationTokenHash(undefined), false)
  assert.equal(isValidConfirmationTokenHash(null), false)
})

test(
  'a successful insert with no reference is treated as a safe failure',
  silenceErrors(async () => {
    const { client } = fakeInsertClient({ data: {} })

    const result = await insertAppointment(client, {
      service_id: SERVICE_ID,
      appointment_date: DATE,
      start_time: TIME,
      customer_name: 'Nimal Perera',
      customer_phone: '0773254201',
      customer_email: null,
      notes: null,
      status: 'pending',
      confirmation_token_hash: 'a'.repeat(64),
    })

    assert.deepEqual(result, {
      ok: false,
      error: 'Could not save your appointment. Please try again.',
    })
  }),
)

test('a valid token returns only safe confirmation fields', async () => {
  const { client, calls } = fakeConfirmationClient({ data: confirmationRow })
  const token = generateConfirmationToken()
  const tokenHash = hashConfirmationToken(token)

  const result = await queryBookingConfirmation(client, REFERENCE, token)

  assert.deepEqual(result, {
    reference: REFERENCE,
    serviceName: 'Blood Pressure Check',
    date: DATE,
    time: '10:00',
    status: 'pending',
  })
  assert.deepEqual(Object.keys(result ?? {}).sort(), [
    'date',
    'reference',
    'serviceName',
    'status',
    'time',
  ])

  assert.equal(calls.table, 'appointments')
  assert.equal(calls.select, CONFIRMATION_SELECT)
  assert.deepEqual(calls.filters, [
    ['reference', REFERENCE],
    ['confirmation_token_hash', tokenHash],
  ])
  assert.equal(calls.queries, 1)

  const text = JSON.stringify(result)
  for (const secret of [
    token,
    tokenHash,
    'Private Customer',
    '+94771234567',
    'private@example.com',
    'private note',
  ]) {
    assert.equal(text.includes(secret), false)
  }
})

test('a token hash never appears in the confirmation result', async () => {
  const { client } = fakeConfirmationClient({ data: confirmationRow })
  const token = generateConfirmationToken()
  const tokenHash = hashConfirmationToken(token)

  const result = await queryBookingConfirmation(client, REFERENCE, token)
  const text = JSON.stringify(result)

  assert.equal(text.includes(tokenHash), false)
  assert.equal(text.includes('confirmation_token_hash'), false)
  assert.equal(text.includes(token), false)
})

test('an invalid or malformed token is rejected before any database call', async () => {
  const { client, calls } = fakeConfirmationClient({ data: confirmationRow })

  for (const token of ['', 'short', '!'.repeat(43), `${'a'.repeat(43)}!`]) {
    assert.equal(await queryBookingConfirmation(client, REFERENCE, token), null)
  }
  assert.equal(calls.queries, 0)
})

test('a missing token is rejected before any database call', async () => {
  const { client, calls } = fakeConfirmationClient({ data: confirmationRow })

  assert.equal(await getBookingConfirmation(REFERENCE, ''), null)
  assert.equal(
    await getBookingConfirmation(REFERENCE, undefined as unknown as string),
    null,
  )
  assert.equal(await queryBookingConfirmation(client, REFERENCE, ''), null)
  assert.equal(calls.queries, 0)
})

test('the sequential reference alone cannot retrieve confirmation details', async () => {
  // Without a token, or with a malformed token, no lookup happens at all.
  assert.equal(await getBookingConfirmation(REFERENCE, ''), null)
  assert.equal(await getBookingConfirmation(REFERENCE, 'not-a-token'), null)

  const { client, calls } = fakeConfirmationClient({ data: confirmationRow })
  assert.equal(await queryBookingConfirmation(client, REFERENCE, ''), null)
  assert.equal(calls.queries, 0)
})

test('a wrong but well-formed token returns null', async () => {
  const wrongToken = 'A'.repeat(43)
  const { client, calls } = fakeConfirmationClient({ data: null })

  const result = await queryBookingConfirmation(client, REFERENCE, wrongToken)

  assert.equal(result, null)
  assert.deepEqual(calls.filters, [
    ['reference', REFERENCE],
    ['confirmation_token_hash', hashConfirmationToken(wrongToken)],
  ])
})

test('an invalid reference is rejected before any database call', async () => {
  const { client, calls } = fakeConfirmationClient({ data: confirmationRow })
  const token = generateConfirmationToken()

  assert.equal(await queryBookingConfirmation(client, 'bad', token), null)
  assert.equal(await getBookingConfirmation('bad', token), null)
  assert.equal(calls.queries, 0)
})

test('a malformed confirmation row returns null instead of unsafe data', async () => {
  const token = generateConfirmationToken()
  const { client } = fakeConfirmationClient({
    data: { ...confirmationRow, status: 'unknown' },
  })

  assert.equal(await queryBookingConfirmation(client, REFERENCE, token), null)
})

test(
  'confirmation database errors are handled safely without raw details',
  silenceErrors(async () => {
    const token = generateConfirmationToken()
    const { client } = fakeConfirmationClient({
      error: {
        code: '42P01',
        message: 'relation "appointments" does not exist with secret detail',
      },
    })

    await assert.rejects(
      queryBookingConfirmation(client, REFERENCE, token),
      (error: Error) => {
        assert.equal(error.message, 'Could not load appointment')
        assert.equal(error.message.includes('relation'), false)
        assert.equal(error.message.includes('secret'), false)
        return true
      },
    )
  }),
)
