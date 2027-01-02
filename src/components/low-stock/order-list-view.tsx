'use client'

import { ArrowLeft, Copy, Printer } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  groupBySupplier,
  orderListToText,
  type OrderLine,
} from '@/lib/order-list'

type OrderListViewProps = {
  lines: OrderLine[]
  date: string
  onBack: () => void
}

export function OrderListView({ lines, date, onBack }: OrderListViewProps) {
  const groups = groupBySupplier(lines)

  const handleCopy = async () => {
    if (groups.length === 0) {
      return
    }

    try {
      await navigator.clipboard.writeText(orderListToText(groups, date))
      toast.success('Order list copied')
    } catch {
      toast.error('Unable to copy order list')
    }
  }

  if (lines.length === 0) {
    return (
      <div className="space-y-6">
        <div className="print:hidden">
          <Button variant="outline" onClick={onBack}>
            <ArrowLeft />
            Back to list
          </Button>
        </div>

        <div className="bg-card rounded-xl border p-8 text-center">
          <h2 className="text-lg font-semibold">No products selected</h2>
          <p className="text-muted-foreground mt-2 text-sm">
            Go back to the low-stock list and select at least one product to
            prepare an order list.
          </p>
          <Button className="mt-4" onClick={onBack}>
            <ArrowLeft />
            Back to list
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft />
          Back to list
        </Button>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={handleCopy}>
            <Copy />
            Copy as text
          </Button>

          <Button onClick={() => window.print()}>
            <Printer />
            Print
          </Button>
        </div>
      </div>

      <div className="space-y-6">
        <div className="hidden border-b pb-4 print:block">
          <h1 className="text-xl font-bold">Divine Care Pharmacy</h1>
          <p className="text-sm text-neutral-700">Order List - {date}</p>
        </div>

        <div className="print:hidden">
          <h2 className="text-xl font-bold">Supplier Order List</h2>
          <p className="text-muted-foreground mt-1 text-sm">
            {lines.length} {lines.length === 1 ? 'product' : 'products'} across{' '}
            {groups.length} {groups.length === 1 ? 'supplier' : 'suppliers'} ·
            Order date: {date}
          </p>
        </div>

        {groups.map((group) => (
          <section
            key={group.supplier}
            className="bg-card space-y-3 overflow-hidden rounded-xl border p-4 print:break-inside-avoid print:border-neutral-300"
          >
            <div>
              <h3 className="font-semibold">{group.supplier}</h3>
              <p className="text-muted-foreground text-sm print:text-neutral-700">
                Order date: {date} · {group.lines.length}{' '}
                {group.lines.length === 1 ? 'item' : 'items'}
              </p>

              {group.supplier === 'No supplier set' && (
                <p className="mt-1 text-sm text-amber-700">
                  Add a supplier name to these products before sending an order.
                </p>
              )}
            </div>

            <div className="rounded-lg border print:border-neutral-300">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40 hover:bg-muted/40">
                    <TableHead className="px-4">Product</TableHead>
                    <TableHead className="px-4">Unit</TableHead>
                    <TableHead className="px-4 text-right">Quantity</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {group.lines.map((line) => (
                    <TableRow key={line.productId}>
                      <TableCell className="px-4 py-3 font-medium">
                        {line.name}
                      </TableCell>
                      <TableCell className="px-4 py-3">{line.unit}</TableCell>
                      <TableCell className="px-4 py-3 text-right font-medium tabular-nums">
                        {line.quantity}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
