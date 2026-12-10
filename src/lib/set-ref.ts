import type { Ref } from 'react'

/** Hands `el` to a ref of either kind (callback or object), for a component
 *  that needs the node itself and must pass it on to its caller's ref too. */
export function setRef<T>(ref: Ref<T> | undefined, el: T | null): void {
  if (typeof ref === 'function') ref(el)
  else if (ref) ref.current = el
}
