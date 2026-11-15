
'use client'

import { Copy, Printer, ArrowLeft } from 'lucide-react'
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

export function OrderListView({
  lines,
  date,
  onBack,
}: OrderListViewProps) {
  const groups = groupBySupplier(lines)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(
        orderListToText(groups, date)
      )
      toast.success('Order list copied')
    } catch {
      toast.error('Unable to copy order list')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft />
          Back to list
        </Button>

        <div className="flex gap-2">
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
        <div className="hidden print:block">
          <h1 className="text-xl font-bold">Divine Care Pharmacy</h1>
          <p className="text-sm">Order List - {date}</p>
        </div>

        <h2 className="text-xl font-bold print:hidden">
          Supplier Order List
        </h2>

        {groups.map((group) => (
          <section
            key={group.supplier}
            className="space-y-3 rounded-xl border p-4"
          >
            <div>
              <h3 className="font-semibold">
                {group.supplier}
              </h3>
              <p className="text-sm text-muted-foreground">
                Order date: {date}
              </p>

              {group.supplier === 'No supplier set' && (
                <p className="mt-1 text-sm text-amber-700">
                  Add a supplier name to these products.
                </p>
              )}
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Unit</TableHead>
                  <TableHead>Quantity</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {group.lines.map((line) => (
                  <TableRow key={line.productId}>
                    <TableCell>{line.name}</TableCell>
                    <TableCell>{line.unit}</TableCell>
                    <TableCell>{line.quantity}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </section>
        ))}
      </div>
    </div>
  )
}
