'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { requireUser } from '@/lib/auth'
import { recordMovement } from '@/lib/stock'

const movementSchema = z
  .object({
    productId: z.string().uuid(),
    type: z.enum(['stock_in', 'stock_out', 'adjustment']),
    quantity: z.number().int().min(1),
    direction: z.enum(['add', 'remove']).optional(),
    reason: z.string().trim().optional(),
    reference: z.string().trim().optional(),
  })
  .refine(
    (data) =>
      data.type === 'stock_in' || Boolean(data.reason),
    {
      message: 'A reason is required for stock out and adjustments.',
      path: ['reason'],
    },
  )
  .refine(
    (data) =>
      data.type !== 'adjustment' || Boolean(data.direction),
    {
      message: 'Choose whether to add or remove stock.',
      path: ['direction'],
    },
  )

export async function recordStockMovement(input: unknown) {
  await requireUser('/staff/stock')

  const result = movementSchema.safeParse(input)

  if (!result.success) {
    return {
      ok: false,
      error: result.error.issues[0]?.message || 'Invalid stock details.',
    }
  }

  try {
    const movement = await recordMovement(result.data)

    if (!movement.ok) {
      return movement
    }

    revalidatePath('/staff/stock')
    revalidatePath('/staff/low-stock')
    revalidatePath('/staff')

    return { ok: true }
  } catch {
    return {
      ok: false,
      error: 'Could not save the stock change.',
    }
  }
}