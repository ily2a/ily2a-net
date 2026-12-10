'use client'

import { useCallback, useEffect, useRef, type RefObject } from 'react'
import { inertOthers } from '@/lib/inert-others'

/**
 * While `active`, everything outside `ref`'s element is inert
 * (lib/inert-others.ts): Tab, the pointer and screen readers only reach the
 * modal layer, from its first frame. The booking dialog and the password gate.
 *
 * Returns `release`, for a close that gives focus back to the page in the same
 * handler: a browser ignores focus() on an inert element, so release first.
 * Releasing early is safe; the effect's own cleanup then does nothing.
 */
export function useInertOthers(ref: RefObject<Element | null>, active: boolean): () => void {
  const releaseRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    if (!active || !ref.current) return
    const release = inertOthers(ref.current)
    releaseRef.current = release
    return () => {
      release()
      releaseRef.current = null
    }
  }, [active, ref])

  return useCallback(() => { releaseRef.current?.() }, [])
}
