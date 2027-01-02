'use client'

import { useMemo, useState } from 'react'
import { format } from 'date-fns'
import { ClipboardList, Search, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { LowStockAlert } from '@/components/low-stock/low-stock-alert'
import {
  LowStockTable,
  resolveOrderQuantity,
} from '@/components/low-stock/low-stock-table'
import { OrderListView } from '@/components/low-stock/order-list-view'
import type { LowStockProduct } from '@/lib/low-stock'
import type { OrderLine } from '@/lib/order-list'

type LowStockClientProps = {
  products: LowStockProduct[]
}

type StatusFilter = 'all' | 'out_of_stock' | 'low_stock'

const NO_SUPPLIER_KEY = 'missing'

type SupplierOption = {
  value: string
  label: string
  supplierName: string | null
}

const STATUS_LABELS: Record<StatusFilter, string> = {
  all: 'All statuses',
  out_of_stock: 'Out of Stock',
  low_stock: 'Low Stock',
}

export function LowStockClient({ products }: LowStockClientProps) {
  const [view, setView] = useState<'list' | 'order'>('list')
  const [orderDate, setOrderDate] = useState('')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [quantityDrafts, setQuantityDrafts] = useState<Record<string, string>>(
    {},
  )
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [supplierFilter, setSupplierFilter] = useState('all')

  const outOfStockCount = useMemo(
    () =>
      products.filter((product) => product.status === 'out_of_stock').length,
    [products],
  )
  const lowStockCount = products.length - outOfStockCount

  const supplierOptions = useMemo(() => {
    const namedSuppliers = new Set<string>()
    let hasMissingSupplier = false

    for (const product of products) {
      const trimmed = product.supplierName?.trim()
      if (trimmed) {
        namedSuppliers.add(trimmed)
      } else {
        hasMissingSupplier = true
      }
    }

    const sorted = [...namedSuppliers].sort((a, b) => a.localeCompare(b))
    const options: SupplierOption[] = sorted.map((name) => ({
      value: `supplier:${name}`,
      label: name,
      supplierName: name,
    }))

    if (hasMissingSupplier) {
      options.push({
        value: NO_SUPPLIER_KEY,
        label: 'No supplier set',
        supplierName: null,
      })
    }

    return options
  }, [products])

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase()

    return products.filter((product) => {
      if (statusFilter !== 'all' && product.status !== statusFilter) {
        return false
      }

      const trimmedSupplier = product.supplierName?.trim() ?? ''
      if (supplierFilter !== 'all') {
        const selectedSupplier = supplierOptions.find(
          (option) => option.value === supplierFilter,
        )
        if (!selectedSupplier) {
          return false
        }
        if (trimmedSupplier !== (selectedSupplier.supplierName ?? '')) {
          return false
        }
      }

      if (query !== '') {
        const matchesName = product.name.toLowerCase().includes(query)
        const matchesSupplier = (trimmedSupplier || 'no supplier set')
          .toLowerCase()
          .includes(query)
        return matchesName || matchesSupplier
      }

      return true
    })
  }, [products, search, statusFilter, supplierFilter, supplierOptions])

  const selectedLines: OrderLine[] = useMemo(() => {
    const idSet = new Set(selectedIds)

    return products
      .filter((product) => idSet.has(product.productId))
      .map((product) => ({
        productId: product.productId,
        name: product.name,
        unit: product.unit,
        supplierName: product.supplierName,
        quantity: resolveOrderQuantity(
          quantityDrafts[product.productId],
          product.suggestedQuantity,
        ),
      }))
  }, [products, selectedIds, quantityDrafts])

  const hiddenSelectedCount = useMemo(() => {
    const visibleIdSet = new Set(
      filteredProducts.map((product) => product.productId),
    )
    return selectedIds.filter((id) => !visibleIdSet.has(id)).length
  }, [filteredProducts, selectedIds])

  const hasActiveFilters =
    search.trim() !== '' || statusFilter !== 'all' || supplierFilter !== 'all'

  const handleResetFilters = () => {
    setSearch('')
    setStatusFilter('all')
    setSupplierFilter('all')
  }

  const handleQuantityDraftChange = (productId: string, value: string) => {
    setQuantityDrafts((previous) => ({
      ...previous,
      [productId]: value,
    }))
  }

  const handleGenerateOrderList = () => {
    if (selectedLines.length === 0) {
      return
    }

    setOrderDate(format(new Date(), 'yyyy-MM-dd'))
    setView('order')
  }

  const getSupplierLabel = (value: string | null) => {
    if (!value || value === 'all') {
      return 'All suppliers'
    }
    return (
      supplierOptions.find((option) => option.value === value)?.label ??
      'All suppliers'
    )
  }

  if (view === 'order') {
    return (
      <OrderListView
        lines={selectedLines}
        date={orderDate}
        onBack={() => setView('list')}
      />
    )
  }

  return (
    <div className="space-y-6">
      <LowStockAlert count={products.length} />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card size="sm">
          <CardHeader>
            <CardDescription>Needs Attention</CardDescription>
            <CardTitle className="text-2xl font-bold tabular-nums">
              {products.length}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card size="sm">
          <CardHeader>
            <CardDescription>Out of Stock</CardDescription>
            <CardTitle className="text-destructive text-2xl font-bold tabular-nums">
              {outOfStockCount}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card size="sm">
          <CardHeader>
            <CardDescription>Low Stock</CardDescription>
            <CardTitle className="text-2xl font-bold text-amber-700 tabular-nums">
              {lowStockCount}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card size="sm">
          <CardHeader>
            <CardDescription>Selected for Order</CardDescription>
            <CardTitle className="text-primary text-2xl font-bold tabular-nums">
              {selectedLines.length}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {products.length > 0 ? (
        <div className="bg-card flex flex-col gap-3 rounded-xl border p-4 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
            <Input
              type="search"
              placeholder="Search by product or supplier..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="pl-8"
              aria-label="Search low-stock products"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={statusFilter}
              onValueChange={(value) =>
                setStatusFilter((value as StatusFilter | null) ?? 'all')
              }
            >
              <SelectTrigger className="w-40" aria-label="Filter by status">
                <SelectValue>
                  {(value: StatusFilter | null) =>
                    STATUS_LABELS[value ?? 'all']
                  }
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="out_of_stock">Out of Stock</SelectItem>
                <SelectItem value="low_stock">Low Stock</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={supplierFilter}
              onValueChange={(value) => setSupplierFilter(value ?? 'all')}
            >
              <SelectTrigger className="w-52" aria-label="Filter by supplier">
                <SelectValue>
                  {(value: string | null) => getSupplierLabel(value)}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All suppliers</SelectItem>
                {supplierOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {hasActiveFilters ? (
              <Button variant="ghost" size="sm" onClick={handleResetFilters}>
                <X />
                Clear filters
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      {products.length > 0 && filteredProducts.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center">
            <h3 className="font-semibold">No products match your filters</h3>
            <p className="text-muted-foreground mt-1 text-sm">
              Try adjusting your search query, status, or supplier filter.
            </p>
            <Button
              variant="outline"
              className="mt-4"
              onClick={handleResetFilters}
            >
              Reset filters
            </Button>
          </CardContent>
        </Card>
      ) : (
        <LowStockTable
          products={filteredProducts}
          selectedIds={selectedIds}
          quantityDrafts={quantityDrafts}
          onSelectedIdsChange={setSelectedIds}
          onQuantityDraftChange={handleQuantityDraftChange}
        />
      )}

      {products.length > 0 ? (
        <div className="bg-card sticky bottom-4 z-10 flex flex-col gap-3 rounded-xl border p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm">
            <span className="font-semibold tabular-nums">
              {selectedLines.length}{' '}
              {selectedLines.length === 1 ? 'product' : 'products'}
            </span>{' '}
            <span className="text-muted-foreground">
              selected for order list
            </span>
            {hiddenSelectedCount > 0 ? (
              <p className="text-muted-foreground mt-0.5 text-xs">
                {hiddenSelectedCount} selected{' '}
                {hiddenSelectedCount === 1 ? 'item is' : 'items are'} currently
                hidden by filters and will still be included.
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => setSelectedIds([])}
              disabled={selectedLines.length === 0}
            >
              Clear selection
            </Button>

            <Button
              onClick={handleGenerateOrderList}
              disabled={selectedLines.length === 0}
            >
              <ClipboardList />
              Generate order list
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
