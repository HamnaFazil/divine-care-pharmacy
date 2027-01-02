'use client'

import { useState } from 'react'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { OrderLine } from '@/lib/order-list'

export type LowStockProduct = {
  productId: string
  name: string
  unit: string
  currentStock: number
  reorderLevel: number
  supplierName: string | null
  status: 'low_stock' | 'out_of_stock'
  suggestedQuantity: number
}

type LowStockTableProps = {
  products: LowStockProduct[]
  selectedIds?: string[]
  quantityDrafts?: Record<string, string>
  onSelectedIdsChange?: (ids: string[]) => void
  onQuantityDraftChange?: (productId: string, value: string) => void
  onSelectionChange?: (lines: OrderLine[]) => void
}

function getFallbackQuantity(product: LowStockProduct) {
  const truncated = Math.trunc(product.suggestedQuantity)
  return Number.isFinite(truncated) && truncated >= 1 ? truncated : 1
}

export function resolveOrderQuantity(
  draft: string | undefined,
  fallback: number,
) {
  if (draft === undefined || draft.trim() === '') {
    return Math.max(1, Math.trunc(fallback) || 1)
  }

  const parsed = Number.parseInt(draft, 10)
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : 1
}

function buildOrderLines(
  products: LowStockProduct[],
  ids: string[],
  drafts: Record<string, string>,
): OrderLine[] {
  const idSet = new Set(ids)

  return products
    .filter((product) => idSet.has(product.productId))
    .map((product) => ({
      productId: product.productId,
      name: product.name,
      unit: product.unit,
      supplierName: product.supplierName,
      quantity: resolveOrderQuantity(
        drafts[product.productId],
        getFallbackQuantity(product),
      ),
    }))
}

export function LowStockTable({
  products,
  selectedIds: controlledSelectedIds,
  quantityDrafts: controlledQuantityDrafts,
  onSelectedIdsChange,
  onQuantityDraftChange,
  onSelectionChange,
}: LowStockTableProps) {
  const [internalSelectedIds, setInternalSelectedIds] = useState<string[]>([])
  const [internalQuantityDrafts, setInternalQuantityDrafts] = useState<
    Record<string, string>
  >({})

  const selectedIds = controlledSelectedIds ?? internalSelectedIds
  const quantityDrafts = controlledQuantityDrafts ?? internalQuantityDrafts

  const selectedIdSet = new Set(selectedIds)
  const visibleIds = products.map((product) => product.productId)
  const visibleSelectedCount = products.filter((product) =>
    selectedIdSet.has(product.productId),
  ).length
  const allVisibleSelected =
    products.length > 0 && visibleSelectedCount === products.length
  const someVisibleSelected = visibleSelectedCount > 0 && !allVisibleSelected

  const commitSelectedIds = (nextIds: string[]) => {
    if (controlledSelectedIds === undefined) {
      setInternalSelectedIds(nextIds)
    }

    onSelectedIdsChange?.(nextIds)
    onSelectionChange?.(buildOrderLines(products, nextIds, quantityDrafts))
  }

  const commitQuantityDraft = (productId: string, nextValue: string) => {
    const nextDrafts = {
      ...quantityDrafts,
      [productId]: nextValue,
    }

    if (controlledQuantityDrafts === undefined) {
      setInternalQuantityDrafts(nextDrafts)
    }

    onQuantityDraftChange?.(productId, nextValue)
    onSelectionChange?.(buildOrderLines(products, selectedIds, nextDrafts))
  }

  const handleRowSelection = (productId: string, checked: boolean) => {
    const nextIds = checked
      ? selectedIdSet.has(productId)
        ? selectedIds
        : [...selectedIds, productId]
      : selectedIds.filter((id) => id !== productId)

    commitSelectedIds(nextIds)
  }

  const handleSelectAll = (checked: boolean) => {
    const visibleIdSet = new Set(visibleIds)
    const hiddenSelectedIds = selectedIds.filter((id) => !visibleIdSet.has(id))
    const nextIds = checked
      ? [...hiddenSelectedIds, ...visibleIds]
      : hiddenSelectedIds

    commitSelectedIds(nextIds)
  }

  const handleQuantityChange = (productId: string, value: string) => {
    if (value !== '' && !/^\d+$/.test(value)) {
      return
    }

    commitQuantityDraft(productId, value)
  }

  const handleQuantityBlur = (product: LowStockProduct) => {
    const fallback = getFallbackQuantity(product)
    const normalized = String(
      resolveOrderQuantity(quantityDrafts[product.productId], fallback),
    )

    if (quantityDrafts[product.productId] !== normalized) {
      commitQuantityDraft(product.productId, normalized)
    }
  }

  if (products.length === 0) {
    return (
      <div className="bg-card rounded-xl border p-8 text-center">
        <h3 className="font-semibold">Nothing to restock</h3>
        <p className="text-muted-foreground mt-2 text-sm">
          All products are above their reorder level.
        </p>
      </div>
    )
  }

  return (
    <div className="bg-card overflow-hidden rounded-xl border">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/40 hover:bg-muted/40">
            <TableHead className="w-12 px-4">
              <Checkbox
                checked={allVisibleSelected}
                indeterminate={someVisibleSelected}
                onCheckedChange={(checked) => handleSelectAll(Boolean(checked))}
                aria-label="Select all visible low-stock products"
              />
            </TableHead>
            <TableHead className="px-4">Product</TableHead>
            <TableHead className="px-4">Stock</TableHead>
            <TableHead className="px-4">Reorder Level</TableHead>
            <TableHead className="px-4">Short By</TableHead>
            <TableHead className="px-4">Supplier</TableHead>
            <TableHead className="px-4">Status</TableHead>
            <TableHead className="px-4">Order Qty</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {products.map((product) => {
            const isSelected = selectedIdSet.has(product.productId)
            const fallbackQuantity = getFallbackQuantity(product)
            const displayQuantity =
              quantityDrafts[product.productId] ?? String(fallbackQuantity)
            const shortBy = Math.max(
              product.reorderLevel - product.currentStock,
              0,
            )

            return (
              <TableRow
                key={product.productId}
                data-state={isSelected ? 'selected' : undefined}
                className={cn(isSelected && 'bg-brand-light-green/40')}
              >
                <TableCell className="px-4 py-3">
                  <Checkbox
                    checked={isSelected}
                    onCheckedChange={(checked) =>
                      handleRowSelection(product.productId, Boolean(checked))
                    }
                    aria-label={`Select ${product.name}`}
                  />
                </TableCell>

                <TableCell className="px-4 py-3 font-medium">
                  {product.name}
                </TableCell>

                <TableCell className="px-4 py-3 tabular-nums">
                  {product.currentStock} {product.unit}
                </TableCell>

                <TableCell className="px-4 py-3 tabular-nums">
                  {product.reorderLevel} {product.unit}
                </TableCell>

                <TableCell className="px-4 py-3 tabular-nums">
                  {shortBy} {product.unit}
                </TableCell>

                <TableCell className="px-4 py-3">
                  {product.supplierName?.trim() || (
                    <span className="text-muted-foreground italic">
                      No supplier set
                    </span>
                  )}
                </TableCell>

                <TableCell className="px-4 py-3">
                  <Badge
                    variant={
                      product.status === 'out_of_stock'
                        ? 'destructive'
                        : 'outline'
                    }
                    className={cn(
                      product.status === 'low_stock' &&
                        'border-amber-200 bg-amber-100 text-amber-800',
                    )}
                  >
                    {product.status === 'out_of_stock'
                      ? 'Out of Stock'
                      : 'Low Stock'}
                  </Badge>
                </TableCell>

                <TableCell className="px-4 py-3">
                  <Input
                    type="number"
                    min={1}
                    step={1}
                    inputMode="numeric"
                    className="w-24 tabular-nums"
                    value={displayQuantity}
                    aria-label={`Order quantity for ${product.name}`}
                    onChange={(event) =>
                      handleQuantityChange(
                        product.productId,
                        event.target.value,
                      )
                    }
                    onBlur={() => handleQuantityBlur(product)}
                  />
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
