import 'server-only'

import { createClient } from '@/lib/supabase/server'
import { getStockStatus, type StockStatus } from './stock-status'

export { getStockStatus, type StockStatus } from './stock-status'

export type StockRow = {
  productId: string
  name: string
  category: string
  unit: string
  reorderLevel: number
  supplierName: string | null
  currentStock: number
  status: StockStatus
}

export async function getStockLevels(): Promise<StockRow[]> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('stock_levels')
    .select('*')
    .eq('is_active', true)
    .order('name')

  if (error) {
    throw new Error('Could not load stock')
  }

  return (data ?? []).map((row) => {
    const currentStock = Number(row.current_stock)
    const reorderLevel = Number(row.reorder_level)

    return {
      productId: row.product_id,
      name: row.name,
      category: row.category,
      unit: row.unit,
      reorderLevel,
      supplierName: row.supplier_name,
      currentStock,
      status: getStockStatus(currentStock, reorderLevel),
    }
  })
}

export type MovementInput = {
  productId: string
  type: 'stock_in' | 'stock_out' | 'adjustment'
  quantity: number
  direction?: 'add' | 'remove'
  reason?: string
  reference?: string
}

export async function recordMovement(input: MovementInput) {
  const supabase = await createClient()

  const change =
    input.type === 'stock_in'
      ? input.quantity
      : input.type === 'stock_out'
        ? -input.quantity
        : input.direction === 'remove'
          ? -input.quantity
          : input.quantity

  const { error } = await supabase.rpc(
    'record_stock_movement',
    {
      p_product_id: input.productId,
      p_type: input.type,
      p_change: change,
      p_reason: input.reason ?? null,
      p_reference: input.reference ?? null,
    },
  )

  if (error) {
    const match = error.message.match(
      /insufficient_stock: only (\d+)/,
    )

    return {
      ok: false as const,
      error: match
        ? `Only ${match[1]} in stock.`
        : 'Could not save the stock change.',
    }
  }

  return { ok: true as const }
}