'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { z } from 'zod'
import ProductForm from '@/components/products/ProductForm'
import { CATEGORIES, productSchema } from '@/lib/products'
import {
  createProduct,
  updateProduct,
  setProductActive,
} from './actions'

type ProductData = z.infer<typeof productSchema>

type Product = ProductData & {
  id: string
  isActive: boolean
}

export default function ProductsClient({
  products,
}: {
  products: Product[]
}) {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [status, setStatus] = useState('active')
  const [page, setPage] = useState(1)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [busy, setBusy] = useState(false)

  const filtered = products.filter((product) => {
    const matchesName = product.name
      .toLowerCase()
      .includes(search.trim().toLowerCase())

    const matchesCategory =
      !category || product.category === category

    const matchesStatus =
      status === 'all' ||
      (status === 'active' ? product.isActive : !product.isActive)

    return matchesName && matchesCategory && matchesStatus
  })

  const pages = Math.max(1, Math.ceil(filtered.length / 25))
  const currentPage = Math.min(page, pages)
  const visible = filtered.slice(
    (currentPage - 1) * 25,
    currentPage * 25,
  )

  function openForm(product: Product | null) {
    setEditing(product)
    setFormOpen(true)
  }

  async function saveProduct(data: ProductData) {
    const save = (confirmed: boolean) =>
      editing
        ? updateProduct(editing.id, data, confirmed)
        : createProduct(data, confirmed)

    let result = await save(false)

    if (result.warning) {
      if (!window.confirm(`${result.warning} Save anyway?`)) {
        return { ok: false, error: 'Save cancelled.' }
      }
      result = await save(true)
    }

    if (result.ok) {
      setFormOpen(false)
      setEditing(null)
      toast.success('Product saved')
    }

    return result
  }

  async function changeStatus(product: Product) {
  const message = product.isActive
    ? 'Deactivate this product? It will no longer appear in stock lists.'
    : 'Reactivate this product?'

  if (!window.confirm(message)) return

  setBusy(true)

  try {
    let result = await setProductActive(
      product.id,
      !product.isActive,
      false,
    )

    if (result.warning) {
      const confirmed = window.confirm(
        `${result.warning} Reactivate anyway?`,
      )

      if (!confirmed) return

      result = await setProductActive(
        product.id,
        !product.isActive,
        true,
      )
    }

    if (result.ok) {
      toast.success('Product status updated')
    } else {
      toast.error(result.error || 'Could not update product.')
    }
  } catch {
    toast.error('Could not update product.')
  } finally {
    setBusy(false)
  }
}

  return (
    <main className="min-w-0 space-y-6 bg-[#F8F9FA] p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-[#0B4D12]">
          Products
        </h1>
        <button
          onClick={() => openForm(null)}
          className="rounded bg-[#1E7A1C] px-4 py-2 text-white"
        >
          + Add Product
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <label>
          Search by name
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            className="mt-1 w-full rounded border bg-white p-2"
          />
        </label>

        <label>
          Category
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value)
              setPage(1)
            }}
            className="mt-1 w-full rounded border bg-white p-2"
          >
            <option value="">All categories</option>
            {CATEGORIES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>

        <label>
          Status
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setPage(1)
            }}
            className="mt-1 w-full rounded border bg-white p-2"
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="all">All</option>
          </select>
        </label>
      </div>

      <button
        onClick={() => {
          setSearch('')
          setCategory('')
          setStatus('active')
          setPage(1)
        }}
        className="rounded border px-4 py-2"
      >
        Clear Filters
      </button>

      {visible.length === 0 ? (
        <div className="rounded border bg-white p-6 text-center">
          <p>
            {products.length === 0
              ? 'No products yet. Add your first product.'
              : 'No products match your filters.'}
          </p>
          <button
            onClick={() => openForm(null)}
            className="mt-3 rounded bg-[#1E7A1C] px-4 py-2 text-white"
          >
            Add Product
          </button>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded border bg-white">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-[#E8F5E9]">
                  {[
                    'Product', 'Category', 'Unit', 'Price',
                    'Reorder level', 'Supplier', 'Status', 'Actions',
                  ].map((label) => (
                    <th key={label} className="p-3">{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible.map((product) => (
                  <tr key={product.id} className="border-t">
                    <td className="p-3">
                      <strong>{product.name}</strong>
                      <div>{product.genericName}</div>
                    </td>
                    <td className="p-3">{product.category}</td>
                    <td className="p-3">{product.unit}</td>
                    <td className="p-3">
                      Rs. {product.sellingPrice.toFixed(2)}
                    </td>
                    <td className="p-3">{product.reorderLevel}</td>
                    <td className="p-3">
                      {product.supplierName || '—'}
                    </td>
                    <td className="p-3">
                      {product.isActive ? 'Active' : 'Inactive'}
                    </td>
                    <td className="space-y-2 p-3">
                      <button
                        onClick={() => openForm(product)}
                        className="block text-[#1E7A1C] underline"
                      >
                        Edit
                      </button>
                      <button
                        disabled={busy}
                        onClick={() => changeStatus(product)}
                        className="block underline"
                      >
                        {product.isActive ? 'Deactivate' : 'Reactivate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center gap-4">
            <button
              disabled={currentPage <= 1}
              onClick={() => setPage(currentPage - 1)}
            >
              Previous
            </button>
            <span>Page {currentPage} of {pages}</span>
            <button
              disabled={currentPage >= pages}
              onClick={() => setPage(currentPage + 1)}
            >
              Next
            </button>
          </div>
        </>
      )}

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-label={editing ? 'Edit Product' : 'Add Product'}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded bg-white p-5"
          >
            <ProductForm
              key={editing?.id ?? 'new'}
              initial={editing ?? undefined}
              onSave={saveProduct}
              onCancel={() => setFormOpen(false)}
            />
          </div>
        </div>
      )}
    </main>
  )
}