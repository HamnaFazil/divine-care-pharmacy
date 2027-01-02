import type { LowStockProduct } from '@/components/low-stock/low-stock-table'
import { getStockStatus } from './stock-status.ts'
import { suggestQuantity } from './order-list.ts'

/**
 * Confirmed column list for the migrated `public.stock_levels` view.
 * Reusable in a server-side query: `.from('stock_levels').select(STOCK_LEVEL_COLUMNS)`.
 */
export const STOCK_LEVEL_COLUMNS =
  'product_id, name, category, unit, reorder_level, supplier_name, is_active, current_stock' as const

/**
 * Row shape returned by the migrated `public.stock_levels` database view.
 *
 * `supplier_name` is `string | null`; null or blank values normalize to `null`
 * (displayed and grouped as "No supplier set" in the UI).
 *
 * Note: PostgreSQL `bigint` / `integer` (`current_stock`) can arrive as either
 * a `number` or a numeric `string` depending on driver/serialization settings.
 */
export type StockLevelRow = {
  product_id: string
  name: string
  category: string
  unit: string
  reorder_level: number
  supplier_name: string | null
  is_active: boolean
  current_stock: number | string
}

export type StockStatus = LowStockProduct['status']

const INTEGER_STRING_PATTERN = /^-?\d+$/

function assertNonEmptyString(
  value: unknown,
  fieldName: string,
  rowLabel: string,
): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(
      `Invalid stock_levels row (${rowLabel}): "${fieldName}" must be a non-empty string.`,
    )
  }

  return value.trim()
}

function parseSafeInteger(
  value: unknown,
  fieldName: string,
  rowLabel: string,
  { allowString = false, min }: { allowString?: boolean; min?: number } = {},
): number {
  let parsed: number

  if (typeof value === 'number') {
    parsed = value
  } else if (allowString && typeof value === 'string') {
    const trimmed = value.trim()
    if (!INTEGER_STRING_PATTERN.test(trimmed)) {
      throw new Error(
        `Invalid stock_levels row (${rowLabel}): "${fieldName}" must be a valid integer.`,
      )
    }
    parsed = Number(trimmed)
  } else {
    throw new Error(
      `Invalid stock_levels row (${rowLabel}): "${fieldName}" must be a finite integer.`,
    )
  }

  if (!Number.isSafeInteger(parsed)) {
    throw new Error(
      `Invalid stock_levels row (${rowLabel}): "${fieldName}" must be a safe integer.`,
    )
  }

  if (min !== undefined && parsed < min) {
    throw new Error(
      `Invalid stock_levels row (${rowLabel}): "${fieldName}" must be >= ${min}.`,
    )
  }

  return parsed
}

/**
 * Normalizes nullable/blank supplier names to trimmed text or `null`.
 * Throws if a non-string, non-nullish value is passed at runtime.
 */
export function normalizeSupplierName(
  supplierName: unknown,
  rowLabel = 'unknown',
): string | null {
  if (supplierName === null || supplierName === undefined) {
    return null
  }

  if (typeof supplierName !== 'string') {
    throw new Error(
      `Invalid stock_levels row (${rowLabel}): "supplier_name" must be a string or null.`,
    )
  }

  const trimmed = supplierName.trim()
  return trimmed === '' ? null : trimmed
}

/**
 * Derives the SA-1 low-stock status from validated integer values.
 * Returns `null` for adequately stocked products so they stay out of this list.
 */
export function deriveStockStatus(
  currentStock: number,
  reorderLevel: number,
): StockStatus | null {
  const validCurrentStock = parseSafeInteger(
    currentStock,
    'current_stock',
    'deriveStockStatus',
  )
  const validReorderLevel = parseSafeInteger(
    reorderLevel,
    'reorder_level',
    'deriveStockStatus',
    { min: 0 },
  )

  const status = getStockStatus(validCurrentStock, validReorderLevel)
  return status === 'in_stock' ? null : status
}

/**
 * Validates and maps a single `public.stock_levels` row into a
 * `LowStockProduct` for the SA-1 UI.
 *
 * Returns `null` when the product is inactive or above its reorder level.
 * Throws a descriptive `Error` when the row fails validation so malformed
 * database data is never silently accepted.
 */
export function mapStockLevelToLowStockProduct(
  row: StockLevelRow,
): LowStockProduct | null {
  if (row === null || typeof row !== 'object') {
    throw new Error('Invalid stock_levels row: expected an object.')
  }

  const provisionalId =
    typeof row.product_id === 'string' && row.product_id.trim() !== ''
      ? row.product_id.trim()
      : 'unknown'

  const productId = assertNonEmptyString(
    row.product_id,
    'product_id',
    provisionalId,
  )
  const name = assertNonEmptyString(row.name, 'name', productId)
  assertNonEmptyString(row.category, 'category', productId)
  const unit = assertNonEmptyString(row.unit, 'unit', productId)

  if (typeof row.is_active !== 'boolean') {
    throw new Error(
      `Invalid stock_levels row (${productId}): "is_active" must be a boolean.`,
    )
  }

  const reorderLevel = parseSafeInteger(
    row.reorder_level,
    'reorder_level',
    productId,
    { min: 0 },
  )
  const currentStock = parseSafeInteger(
    row.current_stock,
    'current_stock',
    productId,
    { allowString: true },
  )
  const supplierName = normalizeSupplierName(row.supplier_name, productId)

  if (!row.is_active) {
    return null
  }

  const status = deriveStockStatus(currentStock, reorderLevel)
  if (status === null) {
    return null
  }

  return {
    productId,
    name,
    unit,
    currentStock,
    reorderLevel,
    supplierName,
    status,
    suggestedQuantity: suggestQuantity(reorderLevel, currentStock),
  }
}

/**
 * Validates, filters, maps, and deterministically sorts rows from
 * `public.stock_levels` into `LowStockProduct[]` for the SA-1 UI.
 *
 * Out-of-stock products are ordered before low-stock products, then sorted
 * alphabetically by product name.
 */
export function mapStockLevelsToLowStockProducts(
  rows: readonly StockLevelRow[],
): LowStockProduct[] {
  if (!Array.isArray(rows)) {
    throw new Error('Invalid stock_levels result: expected an array of rows.')
  }

  const mapped: LowStockProduct[] = []

  for (const row of rows) {
    const product = mapStockLevelToLowStockProduct(row)
    if (product !== null) {
      mapped.push(product)
    }
  }

  return mapped.sort((a, b) => {
    if (a.status !== b.status) {
      return a.status === 'out_of_stock' ? -1 : 1
    }

    return a.name.localeCompare(b.name)
  })
}
