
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
  onSelectionChange?: (
    selectedProducts: LowStockProduct[]
  ) => void
}

export function LowStockTable({
  products,
  onSelectionChange,
}: LowStockTableProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [quantities, setQuantities] = useState<Record<string, number>>(
    Object.fromEntries(
      products.map((product) => [
        product.productId,
        product.suggestedQuantity,
      ])
    )
  )

  const handleSelection = (productId: string, checked: boolean) => {
    const nextIds = checked
      ? [...selectedIds, productId]
      : selectedIds.filter((id) => id !== productId)

    setSelectedIds(nextIds)

    onSelectionChange?.(
      products
        .filter((product) => nextIds.includes(product.productId))
        .map((product) => ({
          ...product,
          suggestedQuantity: quantities[product.productId],
        }))
    )
  }

  const handleSelectAll = (checked: boolean) => {
    const nextIds = checked
      ? products.map((product) => product.productId)
      : []

    setSelectedIds(nextIds)

    onSelectionChange?.(
      products
        .filter((product) => nextIds.includes(product.productId))
        .map((product) => ({
          ...product,
          suggestedQuantity: quantities[product.productId],
        }))
    )
  }

  const handleQuantityChange = (productId: string, value: string) => {
  const quantity = Math.max(1, Number(value) || 1)

  setQuantities((previous) => {
    const updated = {
      ...previous,
      [productId]: quantity,
    }

    onSelectionChange?.(
      products
        .filter((product) => selectedIds.includes(product.productId))
        .map((product) => ({
          ...product,
          suggestedQuantity: updated[product.productId],
        }))
    )

    return updated
  })
}
  if (products.length === 0) {
    return (
      <div className="rounded-xl border p-8 text-center">
        <h3 className="font-semibold">Nothing to restock</h3>
        <p className="mt-2 text-sm text-muted-foreground">
          All products are above their reorder level.
        </p>
      </div>
    )
  }

  return (
    <div className="rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>
              <Checkbox
                checked={
                  products.length > 0 &&
                  selectedIds.length === products.length
                }
                onCheckedChange={handleSelectAll}
              />
            </TableHead>
            <TableHead>Product</TableHead>
            <TableHead>Stock</TableHead>
            <TableHead>Reorder Level</TableHead>
            <TableHead>Short By</TableHead>
            <TableHead>Supplier</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Quantity</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {products.map((product) => (
            <TableRow key={product.productId}>
              <TableCell>
                <Checkbox
                  checked={selectedIds.includes(product.productId)}
                  onCheckedChange={(checked) =>
                    handleSelection(product.productId, checked)
                  }
                />
              </TableCell>

              <TableCell className="font-medium">
                {product.name}
              </TableCell>

              <TableCell>
                {product.currentStock} {product.unit}
              </TableCell>

              <TableCell>
                {product.reorderLevel} {product.unit}
              </TableCell>

              <TableCell>
                {Math.max(
                  product.reorderLevel - product.currentStock,
                  0
                )}
              </TableCell>

              <TableCell>
                {product.supplierName || 'No supplier set'}
              </TableCell>

              <TableCell>
                <Badge
                  variant={
                    product.status === 'out_of_stock'
                      ? 'destructive'
                      : 'secondary'
                  }
                >
                  {product.status === 'out_of_stock'
                    ? 'Out of Stock'
                    : 'Low Stock'}
                </Badge>
              </TableCell>

              <TableCell>
                <Input
                  type="number"
                  min={1}
                  className="w-24"
                  value={quantities[product.productId] ?? 1}
                  onChange={(event) =>
                    handleQuantityChange(
                      product.productId,
                      event.target.value
                    )
                  }
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
