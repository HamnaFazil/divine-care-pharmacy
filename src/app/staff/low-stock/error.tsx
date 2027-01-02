'use client'

import { AlertCircle, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

type LowStockErrorProps = {
  error: Error & { digest?: string }
  reset: () => void
}

export default function LowStockError({ reset }: LowStockErrorProps) {
  return (
    <div className="mx-auto flex w-full max-w-6xl items-center justify-center py-10">
      <Card className="w-full max-w-md text-center">
        <CardContent className="space-y-4 py-8">
          <AlertCircle className="text-destructive mx-auto size-10" />
          <div className="space-y-1">
            <h1 className="text-lg font-semibold">
              Unable to load low-stock items
            </h1>
            <p className="text-muted-foreground text-sm">
              An unexpected error occurred while loading. Please try again.
            </p>
          </div>
          <Button onClick={reset}>
            <RotateCcw />
            Try again
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
