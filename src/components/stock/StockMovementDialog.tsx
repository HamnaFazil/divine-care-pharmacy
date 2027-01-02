'use client'

import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { recordStockMovement } from '@/app/staff/stock/actions'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

type Props = {
  productId: string
  productName: string
  initialType: 'stock_in' | 'stock_out'
}

export default function StockMovementDialog({
  productId,
  productName,
  initialType,
}: Props) {
  const [open, setOpen] = useState(false)
  const [type, setType] = useState<
    'stock_in' | 'stock_out' | 'adjustment'
  >(initialType)
  const [direction, setDirection] = useState<'add' | 'remove'>('add')
  const [quantity, setQuantity] = useState('')
  const [reason, setReason] = useState('')
  const [reference, setReference] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  function handleOpenChange(nextOpen: boolean) {
    if (saving) return

    if (nextOpen) {
      setType(initialType)
      setDirection('add')
      setQuantity('')
      setReason('')
      setReference('')
      setError('')
    }

    setOpen(nextOpen)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const amount = Number(quantity)

    if (!Number.isSafeInteger(amount) || amount < 1) {
      setError('Enter a whole number of at least 1.')
      return
    }

    if (type !== 'stock_in' && !reason.trim()) {
      setError('Enter a reason for this change.')
      return
    }

    setError('')
    setSaving(true)

    try {
      const result = await recordStockMovement({
        productId,
        type,
        quantity: amount,
        direction: type === 'adjustment' ? direction : undefined,
        reason: reason.trim() || undefined,
        reference: reference.trim() || undefined,
      })

      if (!result.ok) {
        setError(result.error || 'Could not update stock.')
        return
      }

      toast.success('Stock updated')
      setOpen(false)
    } catch {
      setError('Could not update stock. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => handleOpenChange(true)}
        className="rounded border px-3 py-2 text-sm"
      >
        {initialType === 'stock_in' ? 'Add stock' : 'Remove stock'}
      </button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Update stock</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="font-medium">{productName}</p>

            <label className="block">
              Movement type
              <select
                value={type}
                onChange={(event) =>
                  setType(event.target.value as typeof type)
                }
                className="mt-1 w-full rounded border p-2"
              >
                <option value="stock_in">Add stock</option>
                <option value="stock_out">Remove stock</option>
                <option value="adjustment">Correction</option>
              </select>
            </label>

            {type === 'adjustment' && (
              <label className="block">
                Correction direction
                <select
                  value={direction}
                  onChange={(event) =>
                    setDirection(event.target.value as 'add' | 'remove')
                  }
                  className="mt-1 w-full rounded border p-2"
                >
                  <option value="add">Increase stock</option>
                  <option value="remove">Decrease stock</option>
                </select>
              </label>
            )}

            <label className="block">
              Quantity
              <input
                type="number"
                min="1"
                step="1"
                required
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
                className="mt-1 w-full rounded border p-2"
              />
            </label>

            <label className="block">
              Reason {type !== 'stock_in' ? '*' : '(optional)'}
              <input
                list="stock-reasons"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                required={type !== 'stock_in'}
                className="mt-1 w-full rounded border p-2"
              />
            </label>

            <datalist id="stock-reasons">
              <option value="Sold" />
              <option value="Damaged" />
              <option value="Expired" />
              <option value="Counting correction" />
            </datalist>

            <label className="block">
              Reference (optional)
              <input
                value={reference}
                onChange={(event) => setReference(event.target.value)}
                className="mt-1 w-full rounded border p-2"
              />
            </label>

            {error && (
              <p role="alert" className="text-red-600">
                {error}
              </p>
            )}

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded bg-green-700 px-4 py-2 text-white"
              >
                {saving ? 'Saving...' : 'Save'}
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => handleOpenChange(false)}
                className="rounded border px-4 py-2"
              >
                Cancel
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}