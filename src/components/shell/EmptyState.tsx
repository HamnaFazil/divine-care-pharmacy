import type { ReactNode } from 'react'

/**
 * A friendly message for a screen with no rows yet. The optional action is
 * usually a Button or Link, for example "Add product".
 */
export function EmptyState({
  message,
  action,
}: {
  message: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="rounded-xl border border-dashed bg-white p-8 text-center">
      <p className="text-sm text-slate-600">{message}</p>
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  )
}
