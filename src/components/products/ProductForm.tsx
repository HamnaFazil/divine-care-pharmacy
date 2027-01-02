'use client'

import { useState, type FormEvent } from 'react'
import { CATEGORIES, UNITS, productSchema } from '@/lib/products'
import { z } from 'zod'

type ProductData = z.infer<typeof productSchema>

type ProductFormProps = {
  initial?: ProductData
  onSave: (data: ProductData) => Promise<{
    ok: boolean
    error?: string
  }>
  onCancel: () => void
}

export default function ProductForm({
  initial,
  onSave,
  onCancel,
}: ProductFormProps) {
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const values = Object.fromEntries(
      new FormData(event.currentTarget)
    )

    const result = productSchema.safeParse(values)

    if (!result.success) {
      const messages: Record<string, string> = {}

      for (const issue of result.error.issues) {
        messages[String(issue.path[0])] = issue.message
      }

      setErrors(messages)
      return
    }

    setErrors({})
    setSaving(true)

    try {
      const response = await onSave(result.data)

      if (!response.ok) {
        setErrors({
          form: response.error || 'Could not save product.',
        })
      }
    } catch {
      setErrors({
        form: 'Could not save product. Please try again.',
      })
    } finally {
      setSaving(false)
    }
  }

  const inputClass =
    'w-full rounded border border-gray-300 p-2'

  const fields = [
    ['name', 'Product name *', 'text'],
    ['genericName', 'Generic name', 'text'],
    ['brand', 'Brand', 'text'],
    ['sellingPrice', 'Selling price *', 'number'],
    ['costPrice', 'Cost price *', 'number'],
    ['reorderLevel', 'Reorder level *', 'number'],
    ['supplierName', 'Supplier', 'text'],
  ] as const

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-4"
    >
      <h2 className="text-xl font-bold text-green-800">
        {initial ? 'Edit Product' : 'Add Product'}
      </h2>

      {fields.map(([name, label, type]) => (
        <div key={name}>
          <label
            htmlFor={name}
            className="mb-1 block font-medium"
          >
            {label}
          </label>

          <input
            id={name}
            name={name}
            type={type}
            min={type === 'number' ? 0 : undefined}
            step={
              name === 'reorderLevel'
                ? '1'
                : type === 'number'
                  ? 'any'
                  : undefined
            }
            defaultValue={initial?.[name] ?? ''}
            className={inputClass}
          />

          {errors[name] && (
            <p className="text-sm text-red-600">
              {errors[name]}
            </p>
          )}
        </div>
      ))}

      <div>
        <label
          htmlFor="category"
          className="mb-1 block font-medium"
        >
          Category *
        </label>

        <select
          id="category"
          name="category"
          defaultValue={initial?.category ?? ''}
          className={inputClass}
        >
          <option value="">Select category</option>

          {CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>

        {errors.category && (
          <p className="text-sm text-red-600">
            {errors.category}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="unit"
          className="mb-1 block font-medium"
        >
          Unit *
        </label>

        <select
          id="unit"
          name="unit"
          defaultValue={initial?.unit ?? ''}
          className={inputClass}
        >
          <option value="">Select unit</option>

          {UNITS.map((unit) => (
            <option key={unit} value={unit}>
              {unit}
            </option>
          ))}
        </select>

        {errors.unit && (
          <p className="text-sm text-red-600">
            {errors.unit}
          </p>
        )}
      </div>

      {errors.form && (
        <p className="text-sm text-red-600">
          {errors.form}
        </p>
      )}

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded bg-[#1E7A1C] px-4 py-2 text-white disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save'}
        </button>

        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="rounded border px-4 py-2"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}