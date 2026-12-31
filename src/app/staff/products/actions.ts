'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { requireUser } from '@/lib/auth'
import { productSchema } from '@/lib/products'
import { createClient } from '@/lib/supabase/server'

type ActionResult = {
  ok: boolean
  error?: string
  warning?: string
}

function toProductRow(data: z.infer<typeof productSchema>) {
  return {
    name: data.name,
    generic_name: data.genericName || null,
    category: data.category,
    brand: data.brand || null,
    unit: data.unit,
    selling_price: data.sellingPrice,
    cost_price: data.costPrice,
    reorder_level: data.reorderLevel,
    supplier_name: data.supplierName || null,
  }
}

async function hasDuplicate(
  name: string,
  brand: string | undefined,
  excludeId?: string,
) {
  const supabase = await createClient()

  let query = supabase
    .from('products')
    .select('id')
    .eq('is_active', true)
    .eq('name', name)

  query = brand
    ? query.eq('brand', brand)
    : query.is('brand', null)

  if (excludeId) {
    query = query.neq('id', excludeId)
  }

  const { data, error } = await query.limit(1)

  if (error) throw new Error('Could not check duplicate products.')

  return Boolean(data?.length)
}

export async function createProduct(
  input: unknown,
  confirmDuplicate = false,
): Promise<ActionResult> {
  await requireUser('/staff/products')

  const result = productSchema.safeParse(input)

  if (!result.success) {
    return { ok: false, error: 'Please check the product details.' }
  }

  try {
    if (
      !confirmDuplicate &&
      (await hasDuplicate(result.data.name, result.data.brand))
    ) {
      return {
        ok: false,
        warning: 'An active product with this name and brand already exists.',
      }
    }

    const supabase = await createClient()

    const { error } = await supabase.from('products').insert({
      ...toProductRow(result.data),
      is_active: true,
    })

    if (error) {
      return { ok: false, error: 'Could not save the product.' }
    }

    revalidatePath('/staff/products')
    return { ok: true }
  } catch {
    return { ok: false, error: 'Could not save the product.' }
  }
}

export async function updateProduct(
  id: string,
  input: unknown,
  confirmDuplicate = false,
): Promise<ActionResult> {
  await requireUser('/staff/products')

  if (!z.string().uuid().safeParse(id).success) {
    return { ok: false, error: 'Invalid product ID.' }
  }

  const result = productSchema.safeParse(input)

  if (!result.success) {
    return { ok: false, error: 'Please check the product details.' }
  }

  try {
    if (
      !confirmDuplicate &&
      (await hasDuplicate(result.data.name, result.data.brand, id))
    ) {
      return {
        ok: false,
        warning: 'An active product with this name and brand already exists.',
      }
    }

    const supabase = await createClient()

    const { data, error } = await supabase
      .from('products')
      .update(toProductRow(result.data))
      .eq('id', id)
      .select('id')
      .maybeSingle()

    if (error || !data) {
      return { ok: false, error: 'Could not update the product.' }
    }

    revalidatePath('/staff/products')
    return { ok: true }
  } catch {
    return { ok: false, error: 'Could not update the product.' }
  }
}

export async function setProductActive(
  id: string,
  active: boolean,
): Promise<ActionResult> {
  await requireUser('/staff/products')

  if (
    !z.string().uuid().safeParse(id).success ||
    typeof active !== 'boolean'
  ) {
    return { ok: false, error: 'Invalid product details.' }
  }

  const supabase = await createClient()

  const { data, error } = await supabase
    .from('products')
    .update({ is_active: active })
    .eq('id', id)
    .select('id')
    .maybeSingle()

  if (error || !data) {
    return { ok: false, error: 'Could not change product status.' }
  }

  revalidatePath('/staff/products')
  return { ok: true }
}