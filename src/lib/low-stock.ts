import type { StockRow } from './stock.ts'
import {
  getStockStatus,
  type StockStatus as SharedStockStatus,
} from './stock-status.ts'
import { suggestQuantity } from './order-list.ts'

export type StockStatus = Exclude<SharedStockStatus, 'in_stock'>

export type LowStockProduct = Pick<
  StockRow,
  | 'productId'
  | 'name'
  | 'unit'
  | 'currentStock'
  | 'reorderLevel'
  | 'supplierName'
> & {
  status: StockStatus
  suggestedQuantity: number
}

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
  { min }: { min?: number } = {},
): number {
  if (typeof value !== 'number') {
    throw new Error(
      `Invalid stock_levels row (${rowLabel}): "${fieldName}" must be a finite integer.`,
    )
  }

  if (!Number.isSafeInteger(value)) {
    throw new Error(
      `Invalid stock_levels row (${rowLabel}): "${fieldName}" must be a safe integer.`,
    )
  }

  if (min !== undefined && value < min) {
    throw new Error(
      `Invalid stock_levels row (${rowLabel}): "${fieldName}" must be >= ${min}.`,
    )
  }

  return value
}

function assertStockStatus(
  status: unknown,
  rowLabel: string,
): asserts status is SharedStockStatus {
  if (
    status !== 'in_stock' &&
    status !== 'low_stock' &&
    status !== 'out_of_stock'
  ) {
    throw new Error(
      `Invalid stock_levels row (${rowLabel}): "status" must be a recognized stock status.`,
    )
  }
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
 * Returns `null` when the stock status is `in_stock`.
 * Throws a descriptive `Error` when the row fails validation so malformed
 * database data is never silently accepted.
 */
export function mapStockLevelToLowStockProduct(
  row: StockRow,
): LowStockProduct | null {
  if (row === null || typeof row !== 'object') {
    throw new Error('Invalid stock_levels row: expected an object.')
  }

  const provisionalId =
    typeof row.productId === 'string' && row.productId.trim() !== ''
      ? row.productId.trim()
      : 'unknown'

  const productId = assertNonEmptyString(
    row.productId,
    'product_id',
    provisionalId,
  )
  const name = assertNonEmptyString(row.name, 'name', productId)
  assertNonEmptyString(row.category, 'category', productId)
  const unit = assertNonEmptyString(row.unit, 'unit', productId)

  const reorderLevel = parseSafeInteger(
    row.reorderLevel,
    'reorder_level',
    productId,
    { min: 0 },
  )
  const currentStock = parseSafeInteger(
    row.currentStock,
    'current_stock',
    productId,
  )
  const supplierName = normalizeSupplierName(row.supplierName, productId)

  assertStockStatus(row.status, productId)

  if (row.status === 'in_stock') {
    return null
  }

  return {
    productId,
    name,
    unit,
    currentStock,
    reorderLevel,
    supplierName,
    status: row.status,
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
  rows: readonly StockRow[],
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
