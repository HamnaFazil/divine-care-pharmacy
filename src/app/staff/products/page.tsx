import { Suspense } from 'react'
import { requireUser } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { productSchema } from '@/lib/products'
import ProductsClient from './ProductsClient'

export const instant = false

async function ProductsContent() {
  await requireUser('/staff/products')

  const supabase = await createClient()

  const { data, error } = await supabase
    .from('products')
    .select('*')
    .order('name')

  if (error) {
    return <p>Could not load products. Please try again.</p>
  }

  const products = []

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
      return (
        <p className="p-4 text-red-600">
          A product has invalid details. Please contact your administrator.
        </p>
      )
    }

    products.push({
      ...result.data,
      id: row.id as string,
      isActive: row.is_active as boolean,
    })
  }

  return <ProductsClient products={products} />
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<p className="p-6">Loading products...</p>}>
      <ProductsContent />
    </Suspense>
  )
}