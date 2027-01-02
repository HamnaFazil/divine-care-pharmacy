import { Suspense } from 'react'
import { requireUser } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { productSchema } from '@/lib/products'
import ProductsClient from './ProductsClient'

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

  const products = (data ?? []).map((row) => ({
    ...productSchema.parse({
      name: row.name,
      genericName: row.generic_name ?? '',
      category: row.category,
      brand: row.brand ?? '',
      unit: row.unit,
      sellingPrice: row.selling_price,
      costPrice: row.cost_price,
      reorderLevel: row.reorder_level,
      supplierName: row.supplier_name ?? '',
    }),
    id: row.id as string,
    isActive: row.is_active as boolean,
  }))

  return <ProductsClient products={products} />
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<p className="p-6">Loading products...</p>}>
      <ProductsContent />
    </Suspense>
  )
}