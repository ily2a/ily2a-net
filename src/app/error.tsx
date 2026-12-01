'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import FloatingNav from '@/components/nav/FloatingNav'
import SilentErrorBoundary from '@/components/errors/SilentErrorBoundary'

// `retry` (stable since Next 16.3) re-fetches the failed segment before
// re-rendering it. `reset` only re-renders, which can't recover from a
// Server Component error such as a failed Sanity fetch.
// Named ErrorPage, not Error, so `instanceof Error` below means the global.
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  // Surface the error so a production crash leaves a trace. Server-component
  // errors reach the client only as a digest; log it (removeConsole keeps
  // console.error in prod) instead of discarding the object. A Client
  // Component can throw a non-Error value, so narrow before reading digest.
  useEffect(() => {
    const digest = error instanceof Error ? (error as Error & { digest?: string }).digest : undefined
    console.error('[app/error]', digest ?? error)
  }, [error])

  return (
    <main id="main-content" className="flex items-center justify-center min-h-screen">
      <SilentErrorBoundary><FloatingNav /></SilentErrorBoundary>
      <div className="flex flex-col items-center gap-6 px-4 py-8 text-center tab:px-10 desk:px-14 xl:px-20">
        <h1 className="heading-error text-text-primary">
          Something broke on our end.<br />
          Try refreshing or head back home.
        </h1>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={retry}
            className="btn-label text-brand underline"
          >
            Try again
          </button>
          <Link
            href="/"
            className="btn-label text-brand underline"
          >
            Back home
          </Link>
        </div>
      </div>
    </main>
  )
}
