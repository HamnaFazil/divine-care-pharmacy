import 'server-only'

import { getStockLevels, type StockRow } from '@/lib/stock'
import {
  mapStockLevelsToLowStockProducts,
  type LowStockProduct,
} from '@/lib/low-stock'

export type LowStockQueryResult =
  { ok: true; products: LowStockProduct[] } | { ok: false; error: string }

const LOAD_ERROR_MESSAGE =
  'Could not load low-stock products. Please try again.'
const INVALID_DATA_ERROR_MESSAGE =
  'Some stock level records are invalid and could not be displayed.'

/**
 * Loads active low-stock and out-of-stock products through the shared
 * authenticated server-side stock query and existing RLS policies.
 *
 * The staff layout guards this route. Never replace `getStockLevels()` with a
 * service-role/admin client.
 */
export async function fetchLowStockProducts(): Promise<LowStockQueryResult> {
  let rows: StockRow[]

  try {
    rows = await getStockLevels()
  } catch (queryError) {
    const message =
      queryError instanceof Error ? queryError.message : 'Unknown query error'
    console.error('fetchLowStockProducts: query failed', message)
    return { ok: false, error: LOAD_ERROR_MESSAGE }
  }

  try {
    const products = mapStockLevelsToLowStockProducts(rows)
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
