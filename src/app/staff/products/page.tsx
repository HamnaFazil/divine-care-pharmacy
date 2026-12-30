'use client'

import { useState } from 'react'
import ProductForm from '@/components/products/ProductForm'
import { CATEGORIES } from '@/lib/products'

export default function ProductsPage() {
  const [showForm, setShowForm] = useState(false)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [status, setStatus] = useState('active')

  return (
    <main className="min-w-0 space-y-6 bg-[#F8F9FA] p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-[#0B4D12]">
          Products
        </h1>

        <button
          type="button"
          onClick={() => setShowForm(true)}
          className="rounded-md bg-[#1E7A1C] px-4 py-2 text-white"
        >
          + Add Product
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div>
          <label htmlFor="search" className="mb-1 block">
            Search by name
          </label>
          <input
            id="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search products"
            className="w-full rounded border bg-white p-2"
          />
        </div>

        <div>
          <label htmlFor="category" className="mb-1 block">
            Category
          </label>
          <select
            id="category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="w-full rounded border bg-white p-2"
          >
            <option value="">All categories</option>
            {CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="status" className="mb-1 block">
            Status
          </label>
          <select
            id="status"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="w-full rounded border bg-white p-2"
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="all">All</option>
          </select>
        </div>
      </div>
            <button
        type="button"
        onClick={() => {
          setSearch('')
          setCategory('')
          setStatus('active')
        }}
        className="rounded-md border px-4 py-2 text-[#0B4D12]"
      >
        Clear Filters
      </button>


      <div className="rounded-lg border bg-white p-6 text-center">
        <p> {search || category || status !== 'active'
    ? 'No products match your filters.'
    : 'No products yet. Add your first product.'}</p>
        <button
          type="button"
          onClick={() => setShowForm(true)}
          className="mt-3 rounded bg-[#1E7A1C] px-4 py-2 text-white"
        >
          Add Product
        </button>
      </div>

      {showForm && (
        <dialog
          open
          aria-label="Add Product"
          className="fixed inset-0 z-50 m-auto max-h-[90vh] w-[calc(100%_-_2rem)] max-w-lg overflow-y-auto rounded-lg border bg-white p-5 shadow-lg"
        >
          <ProductForm
            onCancel={() => setShowForm(false)}
            onSave={async () => ({
              ok: false,
              error: 'Product saving is not connected yet.',
            })}
          />
        </dialog>
      )}
    </main>
  )
}