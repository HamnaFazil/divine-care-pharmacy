'use client'

import { useRouter } from 'next/navigation'

import { Button } from '@/components/ui/button'

/** Re-runs the dashboard server query after a load failure. */
export function RetryButton() {
  const router = useRouter()

  return (
    <Button type="button" variant="outline" onClick={() => router.refresh()}>
      Try again
    </Button>
  )
}
