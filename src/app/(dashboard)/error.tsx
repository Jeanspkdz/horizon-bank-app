'use client'

import { useEffect } from 'react'

import { ErrorFallback } from '@/modules/core/components/error'

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.log('[UNEXPECTED_ERROR]', error.message)
  }, [error])

  return (
    <div className="grid h-full place-content-center">
      <ErrorFallback onRetry={reset} />
    </div>
  )
}
