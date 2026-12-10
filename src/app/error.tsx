'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { MessagePage } from '@/components/errors/MessagePage'
import { TextLink } from '@/components/ui/TextLink'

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
    <MessagePage title={<>Something broke on our end.<br />Try refreshing or head back home.</>}>
      <div className="flex gap-3">
        <TextLink as="button" type="button" onClick={retry} variant="action">
          Try again
        </TextLink>
        <TextLink as={Link} href="/" variant="action">
          Back home
        </TextLink>
      </div>
    </MessagePage>
  )
}
