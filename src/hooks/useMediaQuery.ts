'use client'

import { useCallback, useSyncExternalStore } from 'react'

// Live `window.matchMedia(query).matches`. useSyncExternalStore keeps it in
// sync without a setState-in-effect pass and is already right on the first
// render of a client-side mount. On the server and while hydrating it returns
// `serverValue`, so the first client render matches the static HTML; React
// re-renders with the real value straight after hydration.
export function useMediaQuery(query: string, serverValue = false): boolean {
  const subscribe = useCallback((onChange: () => void) => {
    const mql = window.matchMedia(query)
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [query])
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => serverValue,
  )
}
