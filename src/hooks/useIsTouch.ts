'use client'

import { useSyncExternalStore } from 'react'
import { FINE_POINTER_QUERY } from '@/constants/tokens'

// True when there's no mouse or trackpad: FINE_POINTER_QUERY (the `mouse:`
// variant's test) doesn't match. Press feedback and hover-dependent layouts
// follow the input, never the width: a tablet is touch at any size.
// useSyncExternalStore keeps it in sync without a setState-in-effect cascade.
// The server snapshot is false, so server output matches the mouse default.
const subscribe = (onChange: () => void): (() => void) => {
  const mql = window.matchMedia(FINE_POINTER_QUERY)
  mql.addEventListener('change', onChange)
  return () => mql.removeEventListener('change', onChange)
}
const getSnapshot       = () => !window.matchMedia(FINE_POINTER_QUERY).matches
const getServerSnapshot = () => false

export function useIsTouch(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
