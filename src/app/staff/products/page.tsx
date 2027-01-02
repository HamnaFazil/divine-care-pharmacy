import { connection } from 'next/server'
import { Suspense } from 'react'
import { requireUser } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { productSchema } from '@/lib/products'
import ProductsClient from './ProductsClient'
import type { z } from 'zod'

export const instant = false

type Product = z.infer<typeof productSchema> & {
  id: string
  isActive: boolean
}

async function ProductsContent() {
  await connection()
  await requireUser('/staff/products')

  const supabase = await createClient()

  const { data, error } = await supabase
    .from('products')
    .select('*')
    .order('name')

  if (error) {
    return <p className="p-4">Could not load products. Please try again.</p>
  }

  const products: Product[] = []
  let invalidCount = 0

  for (const row of data ?? []) {
    const result = productSchema.safeParse({
      name: row.name,
      genericName: row.generic_name ?? '',
      category: row.category,
      brand: row.brand ?? '',
      unit: row.unit,
      sellingPrice: row.selling_price,
      costPrice: row.cost_price,
      reorderLevel: row.reorder_level,
      supplierName: row.supplier_name ?? '',
    })

    if (!result.success) {
      invalidCount++
      continue
    }

    products.push({
      ...result.data,
      id: row.id as string,
      isActive: row.is_active as boolean,
    })
  }

  return (
    <>
      {invalidCount > 0 && (
        <p role="alert" className="p-4 text-amber-800">
          {invalidCount} product(s) could not be displayed because
          their details are invalid. Please contact your administrator.
        </p>
      )}

      <ProductsClient products={products} />
    </>
  )
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<p className="p-6">Loading products...</p>}>
      <ProductsContent />
    </Suspense>
  )
}