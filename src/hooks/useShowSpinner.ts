'use client'

import { useEffect, useRef, useState } from 'react'
import { SPINNER_HOLD_MS, SPINNER_WAIT_MS } from '@/constants/animations'

/**
 * Whether to show a busy sign (a spinner, "Checking…") for work under way:
 * once it has taken SPINNER_WAIT_MS, and then for at least SPINNER_HOLD_MS,
 * so quick work shows none and a slow one never flashes.
 */
export function useShowSpinner(busy: boolean) {
  const [shown, setShown] = useState(false)
  const since = useRef(0)
  useEffect(() => {
    if (busy === shown) return
    const wait = busy ? SPINNER_WAIT_MS : Math.max(0, since.current + SPINNER_HOLD_MS - performance.now())
    const timer = window.setTimeout(() => {
      if (busy) since.current = performance.now()
      setShown(busy)
    }, wait)
    return () => window.clearTimeout(timer)
  }, [busy, shown])
  return shown
}

/**
 * For work you start yourself: settles as it does, but once a busy sign has
 * shown, not before it has stayed SPINNER_HOLD_MS, so the result takes its
 * place rather than flashing past it.
 */
export async function holdSpinner<T>(work: T | PromiseLike<T>): Promise<Awaited<T>> {
  const since = performance.now()
  try {
    return await work
  } finally {
    const elapsed = performance.now() - since
    const left = SPINNER_WAIT_MS + SPINNER_HOLD_MS - elapsed
    if (elapsed >= SPINNER_WAIT_MS && left > 0) await new Promise((resolve) => window.setTimeout(resolve, left))
  }
}
