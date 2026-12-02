'use client'

import { useMediaQuery } from '@/hooks/useMediaQuery'
import { REDUCED_MOTION_QUERY } from '@/constants/tokens'

/**
 * True when the user has asked for reduced motion in their OS settings, and
 * updates if that changes while the page is open. False on the server and
 * while hydrating (see useMediaQuery).
 */
export function usePrefersReducedMotion(): boolean {
  return useMediaQuery(REDUCED_MOTION_QUERY)
}
