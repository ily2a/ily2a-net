'use client'

import { useRef, type FocusEvent, type KeyboardEvent } from 'react'

/**
 * Motion presses a button on Enter by sending it a pointer press. This gives
 * Space the same, so a key press looks like a click (design.md › Motion
 * rules). Space still clicks the button itself: nothing is prevented.
 */
export function useSpacePress() {
  const held = useRef(false)
  const send = (el: HTMLElement, type: 'down' | 'up' | 'cancel') =>
    el.dispatchEvent(new PointerEvent(`pointer${type}`, { isPrimary: true, bubbles: true }))

  return {
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      const el = event.currentTarget
      if (event.key !== ' ' || held.current || !el.matches('button, [role=button]') || el.matches(':disabled, [aria-disabled=true]')) return
      held.current = true
      send(el, 'down')
    },
    onKeyUp: (event: KeyboardEvent<HTMLElement>) => {
      if (event.key !== ' ' || !held.current) return
      held.current = false
      send(event.currentTarget, 'up')
    },
    onBlur: (event: FocusEvent<HTMLElement>) => {
      if (!held.current) return
      held.current = false
      send(event.currentTarget, 'cancel')
    },
  }
}
