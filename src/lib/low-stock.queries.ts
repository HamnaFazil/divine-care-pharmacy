import 'server-only'

import type { SupabaseClient } from '@supabase/supabase-js'
import type { LowStockProduct } from '@/components/low-stock/low-stock-table'
import {
  STOCK_LEVEL_COLUMNS,
  mapStockLevelsToLowStockProducts,
  type StockLevelRow,
} from '@/lib/low-stock'

export type LowStockQueryResult =
  { ok: true; products: LowStockProduct[] } | { ok: false; error: string }

const LOAD_ERROR_MESSAGE =
  'Could not load low-stock products. Please try again.'
const INVALID_DATA_ERROR_MESSAGE =
  'Some stock level records are invalid and could not be displayed.'

/**
 * Loads active low-stock and out-of-stock products from `public.stock_levels`
 * using the caller's authenticated Supabase server client so existing RLS
 * policies (`is_active_staff()`) are enforced.
 *
 * Requirements for callers (after merging `origin/develop`):
 * - Call `await requireUser('/staff/low-stock')` first.
 * - Pass `await createClient()` from `@/lib/supabase/server`.
 * - Never pass a service-role/admin client.
 */
export async function fetchLowStockProducts(
  supabase: Pick<SupabaseClient, 'from'>,
): Promise<LowStockQueryResult> {
  const { data, error } = await supabase
    .from('stock_levels')
    .select(STOCK_LEVEL_COLUMNS)
    .eq('is_active', true)

  if (error) {
    console.error(
      'fetchLowStockProducts: query failed',
      error.code,
      error.message,
    )
    return { ok: false, error: LOAD_ERROR_MESSAGE }
  }

  try {
    const products = mapStockLevelsToLowStockProducts(
      (data ?? []) as StockLevelRow[],
    )
    return { ok: true, products }
  } catch (validationError) {
    const message =
      validationError instanceof Error
        ? validationError.message
        : 'Unknown validation error'
    console.error('fetchLowStockProducts: invalid stock_levels data', message)
    return { ok: false, error: INVALID_DATA_ERROR_MESSAGE }
  }
}
