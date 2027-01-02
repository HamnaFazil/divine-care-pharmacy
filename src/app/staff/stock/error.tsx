'use client'

export default function StockError({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <section className="space-y-3 p-4 md:p-6">
      <h1 className="text-2xl font-semibold">Stock</h1>

      <p role="alert" className="text-red-700">
        Could not load stock. Please try again.
      </p>

      <button
        type="button"
        onClick={reset}
        className="rounded border px-4 py-2"
      >
        Try again
      </button>
    </section>
  )
}