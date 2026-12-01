'use client'

import { useRef, useState } from 'react'

export type ButtonState = 'default' | 'hover' | 'pressed'

interface ButtonStateHandlers {
  onHoverStart: () => void
  onHoverEnd: () => void
  onTapStart: () => void
  onTap: () => void
  onTapCancel: () => void
}

/**
 * Shared button state machine used across the icon and nav buttons.
 * Handles default / hover / pressed states with Motion event handlers.
 *
 * Motion fires hover only for a mouse, trackpad or pen, never for a finger.
 * So after a tap the button returns to `hover` only while a real hover is in
 * progress; on touch screens of any width it goes back to `default` instead of
 * sticking in the hover style.
 */
export function useButtonState(): {
  state: ButtonState
  handlers: ButtonStateHandlers
} {
  const [state, setState] = useState<ButtonState>('default')
  const hovering = useRef(false)

  const handlers: ButtonStateHandlers = {
    onHoverStart: () => { hovering.current = true;  setState('hover') },
    onHoverEnd:   () => { hovering.current = false; setState('default') },
    onTapStart:   () => setState('pressed'),
    onTap:        () => setState(hovering.current ? 'hover' : 'default'),
    onTapCancel:  () => setState('default'),
  }

  return { state, handlers }
}
