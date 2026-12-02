'use client'

import { useMediaQuery } from '@/hooks/useMediaQuery'
import { FINE_POINTER_QUERY } from '@/constants/tokens'

// True when there's no mouse or trackpad: FINE_POINTER_QUERY (the `mouse:`
// variant's test) doesn't match. Press feedback and hover-dependent layouts
// follow the input, never the width: a tablet is touch at any size.
// The server renders the mouse default (the query matching).
export function useIsTouch(): boolean {
  return !useMediaQuery(FINE_POINTER_QUERY, true)
}
