'use client'

import { ErrorFallback } from '@/components/ErrorFallback'

export default function WantToTryError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return <ErrorFallback error={error} reset={reset} message="We couldn't load your Want to Try list. Please try again." />
}
