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

type ProductData = z.infer<typeof productSchema>

function toProductRow(data: ProductData) {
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

function normalize(value: string | null | undefined) {
  return (value ?? '').trim().toLowerCase()
}

async function hasDuplicate(
  supabase: Awaited<ReturnType<typeof createClient>>,
  name: string,
  brand: string | null | undefined,
  excludeId?: string,
) {
  const normalizedName = normalize(name)
  const normalizedBrand = normalize(brand)

  // Escape SQL pattern characters in product names.
  const pattern = name.trim().replace(/[\\%_]/g, '\\$&')

  let offset = 0
  const pageSize = 100

  while (true) {
    let query = supabase
      .from('products')
      .select('id, name, brand')
      .eq('is_active', true)
      .ilike('name', pattern)
      .order('id')

    if (excludeId) {
      query = query.neq('id', excludeId)
    }

    const { data, error } = await query.range(
      offset,
      offset + pageSize - 1,
    )

    if (error) {
      throw new Error('Could not check duplicate products.')
    }

    const rows = data ?? []

    const found = rows.some(
      (row) =>
        normalize(row.name) === normalizedName &&
        normalize(row.brand) === normalizedBrand,
    )

    if (found) return true
    if (rows.length === 0) return false

    offset += rows.length
  }
}
const duplicateWarning =
  'An active product with this name and brand already exists.'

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
    const supabase = await createClient()

    if (
      !confirmDuplicate &&
      (await hasDuplicate(supabase, result.data.name, result.data.brand))
    ) {
      return { ok: false, warning: duplicateWarning }
    }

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
    const supabase = await createClient()

    if (
      !confirmDuplicate &&
      (await hasDuplicate(
        supabase,
        result.data.name,
        result.data.brand,
        id,
      ))
    ) {
      return { ok: false, warning: duplicateWarning }
    }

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
  confirmDuplicate = false,
): Promise<ActionResult> {
  await requireUser('/staff/products')

  if (
    !z.string().uuid().safeParse(id).success ||
    typeof active !== 'boolean'
  ) {
    return { ok: false, error: 'Invalid product details.' }
  }

  try {
    const supabase = await createClient()

    if (active && !confirmDuplicate) {
      const { data: product, error } = await supabase
        .from('products')
        .select('name, brand')
        .eq('id', id)
        .maybeSingle()

      if (error || !product) {
        return { ok: false, error: 'Could not load the product.' }
      }

      if (
        await hasDuplicate(supabase, product.name, product.brand, id)
      ) {
        return { ok: false, warning: duplicateWarning }
      }
    }

    const { data, error } = await supabase
      .from('products')
      .update({ is_active: active })
      .eq('id', id)
      .select('id')
      .maybeSingle()

    if (error || !data) {
      return {
        ok: false,
        error: 'Could not change product status.',
      }
    }

    revalidatePath('/staff/products')
    return { ok: true }
  } catch {
    return {
      ok: false,
      error: 'Could not change product status.',
    }
  }
}