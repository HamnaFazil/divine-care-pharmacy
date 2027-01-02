import type { Metadata } from 'next'
import { AlertCircle } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { LowStockClient } from '@/components/low-stock/low-stock-client'
import {
  fetchLowStockProducts,
  type LowStockQueryResult,
} from '@/lib/low-stock.queries'

// The staff layout and server Supabase client read request cookies, so this
// route blocks on the server.
export const instant = false

export const metadata: Metadata = {
  title: 'Low Stock & Order List | Divine Care Pharmacy',
  robots: { index: false, follow: false },
}

export default async function LowStockPage() {
  const result: LowStockQueryResult = await fetchLowStockProducts()

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <header className="space-y-1 print:hidden">
        <p className="text-primary text-sm font-medium">Staff Inventory</p>
        <h1 className="text-foreground text-2xl font-bold tracking-tight sm:text-3xl">
          Low Stock &amp; Order List
        </h1>
        <p className="text-muted-foreground text-sm">
          Review products at or below their reorder level, adjust order
          quantities, and generate supplier-grouped order lists.
        </p>
      </header>

      {result.ok ? (
        <LowStockClient products={result.products} />
      ) : (
        <Card role="alert">
          <CardContent className="flex items-start gap-3 py-6">
            <AlertCircle className="text-destructive mt-0.5 size-5 shrink-0" />
            <div className="space-y-1">
              <h2 className="font-semibold">Unable to load low-stock items</h2>
              <p className="text-muted-foreground text-sm">{result.error}</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
